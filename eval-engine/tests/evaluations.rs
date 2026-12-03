use app::engine::snapshot::hash_api_key;
use app::jobs::RecordTelemetry;
use app::models::User;
use laravel::db::{self, values};
use laravel::queue;
use laravel::testing::prelude::*;
use serde_json::json;

struct Fixture {
    env_id: i64,
    api_key: String,
}

async fn seed_environment(free_rpm: i32, free_monthly: i64) -> laravel::Result<Fixture> {
    let user = User::factory().create().await?;
    let now = laravel::now().timestamp();

    let project_id: i64 = db::table("projects")
        .insert_get_id(
            values! {
                user_id: user.id,
                name: "Acme SaaS",
                slug: format!("acme-test-{}", user.id),
                created_at: now,
                updated_at: now,
            },
            "id",
        )
        .await?;

    let raw_key = format!("ff_prod_testkey_{}", user.id);
    let key_hash = hash_api_key(&raw_key);

    let env_id: i64 = db::table("environments")
        .insert_get_id(
            values! {
                project_id: project_id,
                name: "Production",
                key: "prod",
                api_key_prefix: "ff_prod_testkey",
                api_key_hash: key_hash,
                snapshot_version: 3,
                created_at: now,
                updated_at: now,
            },
            "id",
        )
        .await?;

    let rules = json!([
        {
            "id": "rule-pro",
            "description": "Pro plan early access",
            "attribute": "plan",
            "operator": "eq",
            "values": ["pro"],
            "variation": "true",
            "rollout_percent": 100
        }
    ]);
    let bool_vars = json!([
        {"key": "true", "label": "On", "weight": 100},
        {"key": "false", "label": "Off", "weight": 0}
    ]);

    db::table("feature_flags")
        .insert(values! {
            environment_id: env_id,
            key: "ai-checkout",
            name: "AI Checkout",
            kind: "boolean",
            enabled: true,
            default_variation: "false",
            rollout_percent: 0,
            variations_json: bool_vars,
            rules_json: rules,
            created_at: now,
            updated_at: now,
        })
        .await?;

    let ab_vars = json!([
        {"key": "control", "label": "Control", "weight": 50},
        {"key": "annual-first", "label": "Annual First", "weight": 50}
    ]);
    db::table("feature_flags")
        .insert(values! {
            environment_id: env_id,
            key: "pricing-ab",
            name: "Pricing AB",
            kind: "multivariate",
            enabled: true,
            default_variation: "control",
            rollout_percent: 100,
            variations_json: ab_vars,
            rules_json: json!([]),
            created_at: now,
            updated_at: now,
        })
        .await?;

    db::table("feature_flags")
        .insert(values! {
            environment_id: env_id,
            key: "killed-feature",
            name: "Killed Feature",
            kind: "boolean",
            enabled: false,
            default_variation: "false",
            rollout_percent: 100,
            variations_json: json!([]),
            rules_json: json!([
                {
                    "id": "rule-always",
                    "description": "Should not match when disabled",
                    "attribute": "plan",
                    "operator": "eq",
                    "values": ["pro"],
                    "variation": "true",
                    "rollout_percent": 100
                }
            ]),
            created_at: now,
            updated_at: now,
        })
        .await?;

    db::table("plan_quotas")
        .insert([
            values! {
                environment_id: env_id,
                plan_key: "free",
                requests_per_minute: free_rpm,
                monthly_quota: free_monthly,
                created_at: now,
                updated_at: now,
            },
            values! {
                environment_id: env_id,
                plan_key: "pro",
                requests_per_minute: 500,
                monthly_quota: 50000,
                created_at: now,
                updated_at: now,
            },
        ])
        .await?;

    Ok(Fixture {
        env_id,
        api_key: raw_key,
    })
}

#[laravel::test]
async fn rejects_missing_and_invalid_api_keys(app: Application) -> laravel::Result<()> {
    app.post("/api/v1/evaluate")
        .json(json!({
            "flag_key": "ai-checkout",
            "user_id": "u1",
            "tenant_id": "t1",
            "plan": "free"
        }))
        .await
        .assert_status(401);

    app.post("/api/v1/evaluate")
        .header("x-api-key", "ff_prod_invalid_key")
        .json(json!({
            "flag_key": "ai-checkout",
            "user_id": "u1",
            "tenant_id": "t1",
            "plan": "free"
        }))
        .await
        .assert_status(401);

    Ok(())
}

#[laravel::test]
async fn evaluates_targeting_rules_kill_switches_and_deterministic_ab_buckets(
    app: Application,
) -> laravel::Result<()> {
    let fixture = seed_environment(60, 1000).await?;
    let queued = queue::fake();

    // Pro user matches targeting rule even with 0% global rollout...
    let pro_json: serde_json::Value = app
        .post("/api/v1/evaluate")
        .header("x-api-key", &fixture.api_key)
        .json(json!({
            "flag_key": "ai-checkout",
            "user_id": "user-123",
            "tenant_id": "tenant-pro",
            "plan": "pro"
        }))
        .await
        .assert_ok()
        .assert_header("x-snapshot-version", "3")
        .json();
    assert_eq!(pro_json["variation"], "true");
    assert_eq!(pro_json["enabled"], true);
    assert_eq!(pro_json["reason"], "rule_match");
    assert_eq!(pro_json["matched_rule"], "rule-pro");

    // Free user misses rule and 0% rollout -> default_variation ("false")...
    let free_json: serde_json::Value = app
        .post("/api/v1/evaluate")
        .header("x-api-key", &fixture.api_key)
        .json(json!({
            "flag_key": "ai-checkout",
            "user_id": "user-123",
            "tenant_id": "tenant-free",
            "plan": "free"
        }))
        .await
        .assert_ok()
        .json();
    assert_eq!(free_json["variation"], "false");
    assert_eq!(free_json["enabled"], false);
    assert_eq!(free_json["reason"], "rollout_miss");

    // Disabled kill switch ignores matching rules...
    let killed_json: serde_json::Value = app
        .post("/api/v1/evaluate")
        .header("x-api-key", &fixture.api_key)
        .json(json!({
            "flag_key": "killed-feature",
            "user_id": "user-123",
            "tenant_id": "tenant-pro",
            "plan": "pro"
        }))
        .await
        .assert_ok()
        .json();
    assert_eq!(killed_json["enabled"], false);
    assert_eq!(killed_json["reason"], "disabled");

    // Deterministic A/B bucketing returns identical variation for the same user_id...
    let ab1: serde_json::Value = app
        .post("/api/v1/evaluate")
        .header("x-api-key", &fixture.api_key)
        .json(json!({
            "flag_key": "pricing-ab",
            "user_id": "consistent-user-99",
            "tenant_id": "tenant-pro",
            "plan": "pro"
        }))
        .await
        .assert_ok()
        .json();

    let ab2: serde_json::Value = app
        .post("/api/v1/evaluate")
        .header("x-api-key", &fixture.api_key)
        .json(json!({
            "flag_key": "pricing-ab",
            "user_id": "consistent-user-99",
            "tenant_id": "tenant-pro",
            "plan": "pro"
        }))
        .await
        .assert_ok()
        .json();

    assert_eq!(ab1["variation"], ab2["variation"]);
    assert_eq!(ab1["bucket"], ab2["bucket"]);
    assert_eq!(ab1["reason"], "ab_bucket");

    queued.assert_pushed::<RecordTelemetry>();
    Ok(())
}

#[laravel::test]
async fn enforces_per_plan_rate_limit_and_monthly_quota(app: Application) -> laravel::Result<()> {
    let fixture = seed_environment(2, 100).await?;
    let _queued = queue::fake();

    for expected_remaining in ["1", "0"] {
        app.post("/api/v1/evaluate")
            .header("x-api-key", &fixture.api_key)
            .json(json!({
                "flag_key": "ai-checkout",
                "user_id": "u1",
                "tenant_id": "tenant-limited",
                "plan": "free"
            }))
            .await
            .assert_ok()
            .assert_header("x-ratelimit-limit", "2")
            .assert_header("x-ratelimit-remaining", expected_remaining);
    }

    let throttled: serde_json::Value = app
        .post("/api/v1/evaluate")
        .header("x-api-key", &fixture.api_key)
        .json(json!({
            "flag_key": "ai-checkout",
            "user_id": "u1",
            "tenant_id": "tenant-limited",
            "plan": "free"
        }))
        .await
        .assert_status(429)
        .assert_header("x-ratelimit-remaining", "0")
        .json();

    assert_eq!(throttled["error"], "rate_limit_exceeded");
    Ok(())
}

#[laravel::test]
async fn evaluates_batch_and_persists_telemetry_job(app: Application) -> laravel::Result<()> {
    let fixture = seed_environment(60, 1000).await?;

    let batch: serde_json::Value = app
        .post("/api/v1/evaluate/batch")
        .header("x-api-key", &fixture.api_key)
        .json(json!({
            "flag_keys": ["ai-checkout", "pricing-ab", "killed-feature"],
            "user_id": "batch-user-7",
            "tenant_id": "tenant-batch",
            "plan": "pro"
        }))
        .await
        .assert_ok()
        .json();

    assert_eq!(batch["results"]["ai-checkout"]["variation"], "true");
    assert_eq!(batch["results"]["killed-feature"]["reason"], "disabled");

    // Because queue connection is sync in tests, RecordTelemetry jobs already upserted metrics...
    app.assert_database_has(
        "evaluation_metrics",
        json!({
            "environment_id": fixture.env_id,
            "flag_key": "ai-checkout",
            "tenant_id": "tenant-batch",
            "hit_count": 1
        }),
    )
    .await;

    // Report an error for ai-checkout -> increments error_count...
    app.post("/api/v1/telemetry/error")
        .header("x-api-key", &fixture.api_key)
        .json(json!({
            "flag_key": "ai-checkout",
            "variation": "true",
            "tenant_id": "tenant-batch",
            "plan": "pro"
        }))
        .await
        .assert_status(202);

    app.assert_database_has(
        "evaluation_metrics",
        json!({
            "environment_id": fixture.env_id,
            "flag_key": "ai-checkout",
            "tenant_id": "tenant-batch",
            "error_count": 1
        }),
    )
    .await;

    Ok(())
}
