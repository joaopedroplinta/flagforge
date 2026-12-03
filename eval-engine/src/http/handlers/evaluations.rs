use std::collections::HashMap;

use laravel::prelude::*;
use laravel::rate_limit::{self, Limit};
use laravel::validation::ValidRequest;
use serde::Serialize;
use serde_json::json;

use crate::engine::evaluator::{EvalContext, EvalDecision, evaluate_flag};
use crate::engine::quota::{self, QuotaDecision};
use crate::engine::snapshot::{self, EnvironmentSnapshot, LoadedSnapshot};
use crate::jobs::RecordTelemetry;

#[laravel::input]
#[validate(anyone)]
pub struct EvaluateInput {
    #[validate(required, max_length(80))]
    pub flag_key: String,
    #[validate(required, max_length(120))]
    pub user_id: String,
    #[validate(required, max_length(80))]
    pub tenant_id: String,
    #[validate(required, max_length(40))]
    pub plan: String,
    #[serde(default)]
    pub attributes: HashMap<String, String>,
}

#[laravel::input]
#[validate(anyone)]
pub struct BatchEvaluateInput {
    #[validate(required)]
    pub flag_keys: Vec<String>,
    #[validate(required, max_length(120))]
    pub user_id: String,
    #[validate(required, max_length(80))]
    pub tenant_id: String,
    #[validate(required, max_length(40))]
    pub plan: String,
    #[serde(default)]
    pub attributes: HashMap<String, String>,
}

#[laravel::input]
#[validate(anyone)]
pub struct ReportErrorInput {
    #[validate(required, max_length(80))]
    pub flag_key: String,
    #[validate(required, max_length(64))]
    pub variation: String,
    #[validate(required, max_length(80))]
    pub tenant_id: String,
    #[validate(required, max_length(40))]
    pub plan: String,
}

#[derive(Serialize)]
struct EvaluateResponse {
    flag_key: String,
    variation: String,
    enabled: bool,
    reason: &'static str,
    matched_rule: Option<String>,
    bucket: Option<u32>,
    environment: String,
    snapshot_version: i64,
    cache_layer: &'static str,
    quota: QuotaDecision,
}

#[derive(Serialize)]
struct BatchEvaluateResponse {
    environment: String,
    snapshot_version: i64,
    cache_layer: &'static str,
    results: HashMap<String, EvalDecision>,
    quota: QuotaDecision,
}

pub async fn health() -> Json<serde_json::Value> {
    Json(json!({
        "service": "flagforge-eval-engine",
        "framework": "laravel-rust",
        "runtime": "tokio-axum",
        "status": "ok"
    }))
}

pub async fn evaluate(input: ValidRequest<EvaluateInput>) -> laravel::Result<Response> {
    let (form, request) = input.into_parts();

    if let Some(resp) = validate_attributes(&form.attributes) {
        return Ok(resp);
    }

    let loaded = match authenticate_environment(&request).await? {
        AuthOutcome::Ok(s) => s,
        AuthOutcome::Rejected(resp) => return Ok(resp),
    };
    let snapshot = &loaded.snapshot;

    let quota_decision = quota::check_and_consume(snapshot, &form.tenant_id, &form.plan).await?;
    if !quota_decision.allowed {
        dispatch_telemetry(
            snapshot.environment_id,
            form.flag_key.clone(),
            "blocked".to_owned(),
            form.tenant_id,
            quota_decision.plan_key.clone(),
            0,
            1,
            0,
        )
        .await;

        return Ok(quota_exceeded_response(
            snapshot,
            &quota_decision,
            loaded.cache_layer,
        ));
    }

    let ctx = EvalContext {
        user_id: &form.user_id,
        tenant_id: &form.tenant_id,
        plan: &form.plan,
        attributes: &form.attributes,
    };

    let decision = match snapshot.flags.get(&form.flag_key) {
        Some(flag) => evaluate_flag(flag, &ctx),
        None => EvalDecision {
            flag_key: form.flag_key.clone(),
            variation: "false".to_owned(),
            enabled: false,
            reason: "flag_not_found",
            matched_rule: None,
            bucket: None,
        },
    };

    dispatch_telemetry(
        snapshot.environment_id,
        decision.flag_key.clone(),
        decision.variation.clone(),
        form.tenant_id,
        quota_decision.plan_key.clone(),
        1,
        0,
        0,
    )
    .await;

    let body = EvaluateResponse {
        flag_key: decision.flag_key,
        variation: decision.variation,
        enabled: decision.enabled,
        reason: decision.reason,
        matched_rule: decision.matched_rule,
        bucket: decision.bucket,
        environment: snapshot.environment_key.clone(),
        snapshot_version: snapshot.snapshot_version,
        cache_layer: loaded.cache_layer,
        quota: quota_decision.clone(),
    };

    Ok(attach_headers(
        Json(body).into_response(),
        snapshot,
        &quota_decision,
        loaded.cache_layer,
    ))
}

pub async fn evaluate_batch(input: ValidRequest<BatchEvaluateInput>) -> laravel::Result<Response> {
    let (form, request) = input.into_parts();

    if form.flag_keys.is_empty() || form.flag_keys.len() > 50 {
        return Ok((
            StatusCode::UNPROCESSABLE_ENTITY,
            Json(json!({ "message": "Provide between 1 and 50 flag keys per batch." })),
        )
            .into_response());
    }

    if let Some(resp) = validate_attributes(&form.attributes) {
        return Ok(resp);
    }

    let loaded = match authenticate_environment(&request).await? {
        AuthOutcome::Ok(s) => s,
        AuthOutcome::Rejected(resp) => return Ok(resp),
    };
    let snapshot = &loaded.snapshot;

    let quota_decision = quota::check_and_consume(snapshot, &form.tenant_id, &form.plan).await?;
    if !quota_decision.allowed {
        dispatch_telemetry(
            snapshot.environment_id,
            form.flag_keys[0].clone(),
            "blocked".to_owned(),
            form.tenant_id,
            quota_decision.plan_key.clone(),
            0,
            1,
            0,
        )
        .await;

        return Ok(quota_exceeded_response(
            snapshot,
            &quota_decision,
            loaded.cache_layer,
        ));
    }

    let ctx = EvalContext {
        user_id: &form.user_id,
        tenant_id: &form.tenant_id,
        plan: &form.plan,
        attributes: &form.attributes,
    };

    let mut results = HashMap::with_capacity(form.flag_keys.len());
    for key in &form.flag_keys {
        let decision = match snapshot.flags.get(key) {
            Some(flag) => evaluate_flag(flag, &ctx),
            None => EvalDecision {
                flag_key: key.clone(),
                variation: "false".to_owned(),
                enabled: false,
                reason: "flag_not_found",
                matched_rule: None,
                bucket: None,
            },
        };

        dispatch_telemetry(
            snapshot.environment_id,
            decision.flag_key.clone(),
            decision.variation.clone(),
            form.tenant_id.clone(),
            quota_decision.plan_key.clone(),
            1,
            0,
            0,
        )
        .await;

        results.insert(key.clone(), decision);
    }

    let body = BatchEvaluateResponse {
        environment: snapshot.environment_key.clone(),
        snapshot_version: snapshot.snapshot_version,
        cache_layer: loaded.cache_layer,
        results,
        quota: quota_decision.clone(),
    };

    Ok(attach_headers(
        Json(body).into_response(),
        snapshot,
        &quota_decision,
        loaded.cache_layer,
    ))
}

pub async fn report_error(input: ValidRequest<ReportErrorInput>) -> laravel::Result<Response> {
    let (form, request) = input.into_parts();

    let loaded = match authenticate_environment(&request).await? {
        AuthOutcome::Ok(s) => s,
        AuthOutcome::Rejected(resp) => return Ok(resp),
    };

    dispatch_telemetry(
        loaded.snapshot.environment_id,
        form.flag_key,
        form.variation,
        form.tenant_id,
        form.plan.trim().to_lowercase(),
        0,
        0,
        1,
    )
    .await;

    Ok((StatusCode::ACCEPTED, Json(json!({ "accepted": true }))).into_response())
}

enum AuthOutcome {
    Ok(LoadedSnapshot),
    Rejected(Response),
}

async fn authenticate_environment(request: &Request) -> laravel::Result<AuthOutcome> {
    let ip_fail_limit = Limit::per_minute(30);
    let global_fail_limit = Limit::per_minute(300);
    let ip_key = format!("eval:invalid-key:{}", request.ip());
    let global_key = "eval:invalid-key:global";

    for (key, limit) in [(&ip_key, ip_fail_limit), (&global_key.to_owned(), global_fail_limit)] {
        if let Err(too_many) = rate_limit::check(key, limit).await? {
            let wait = too_many.retry_after().as_secs().max(1);
            return Ok(AuthOutcome::Rejected(
                (
                    StatusCode::TOO_MANY_REQUESTS,
                    Json(json!({
                        "error": "too_many_invalid_key_attempts",
                        "retry_after_seconds": wait
                    })),
                )
                    .with_header("retry-after", wait.to_string()),
            ));
        }
    }

    let Some(raw_key) = extract_api_key(request) else {
        let _ = rate_limit::hit(&ip_key, ip_fail_limit).await;
        let _ = rate_limit::hit(global_key, global_fail_limit).await;
        return Ok(AuthOutcome::Rejected(
            (
                StatusCode::UNAUTHORIZED,
                Json(json!({ "error": "missing_api_key" })),
            )
                .into_response(),
        ));
    };

    let key_hash = snapshot::hash_api_key(raw_key);
    let Some(snapshot) = snapshot::load_snapshot(&key_hash).await? else {
        let _ = rate_limit::hit(&ip_key, ip_fail_limit).await;
        let _ = rate_limit::hit(global_key, global_fail_limit).await;
        return Ok(AuthOutcome::Rejected(
            (
                StatusCode::UNAUTHORIZED,
                Json(json!({ "error": "invalid_api_key" })),
            )
                .into_response(),
        ));
    };

    Ok(AuthOutcome::Ok(snapshot))
}

fn validate_attributes(attributes: &HashMap<String, String>) -> Option<Response> {
    if attributes.len() > 32
        || attributes
            .iter()
            .any(|(k, v)| k.len() > 64 || v.len() > 128)
    {
        return Some(
            (
                StatusCode::UNPROCESSABLE_ENTITY,
                Json(json!({
                    "message": "Attributes may contain at most 32 entries (key <= 64 chars, value <= 128 chars)."
                })),
            )
                .into_response(),
        );
    }

    None
}

fn extract_api_key(request: &Request) -> Option<&str> {
    if let Some(header) = request.header("x-api-key") {
        let trimmed = header.trim();
        if !trimmed.is_empty() {
            return Some(trimmed);
        }
    }

    request.bearer_token().filter(|s| !s.is_empty())
}

fn quota_exceeded_response(
    snapshot: &EnvironmentSnapshot,
    decision: &QuotaDecision,
    cache_layer: &'static str,
) -> Response {
    let resp = (
        StatusCode::TOO_MANY_REQUESTS,
        Json(json!({
            "error": decision.block_reason.unwrap_or("quota_exceeded"),
            "retry_after_seconds": decision.retry_after_seconds,
            "quota": decision
        })),
    )
        .with_header("retry-after", decision.retry_after_seconds.to_string());

    attach_headers(resp, snapshot, decision, cache_layer)
}

fn attach_headers(
    resp: Response,
    snapshot: &EnvironmentSnapshot,
    quota: &QuotaDecision,
    cache_layer: &'static str,
) -> Response {
    resp.with_headers([
        ("x-ratelimit-limit", quota.rpm_limit.to_string()),
        ("x-ratelimit-remaining", quota.rpm_remaining.to_string()),
        ("x-quota-limit", quota.monthly_limit.to_string()),
        ("x-quota-used", quota.monthly_used.to_string()),
        ("x-snapshot-version", snapshot.snapshot_version.to_string()),
        ("x-cache-layer", cache_layer.to_owned()),
    ])
}

#[allow(clippy::too_many_arguments)]
async fn dispatch_telemetry(
    environment_id: i64,
    flag_key: String,
    variation: String,
    tenant_id: String,
    plan_key: String,
    hit_delta: i64,
    blocked_delta: i64,
    error_delta: i64,
) {
    let now_secs = laravel::now().timestamp().as_second();
    let bucket_hour_unix = now_secs - now_secs.rem_euclid(3600);

    let job = RecordTelemetry {
        environment_id,
        flag_key,
        variation,
        tenant_id,
        plan_key,
        hit_delta,
        blocked_delta,
        error_delta,
        bucket_hour_unix,
    };

    if let Err(err) = job.dispatch().await {
        tracing::warn!(error = %err, "failed to dispatch telemetry job");
    }
}
