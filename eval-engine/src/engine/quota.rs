use laravel::cache;
use laravel::prelude::*;
use laravel::redis;
use serde::Serialize;

use crate::engine::snapshot::{EnvironmentSnapshot, SnapshotQuota};

const DEFAULT_RPM: i32 = 60;
const DEFAULT_MONTHLY_QUOTA: i64 = 10_000;

const ATOMIC_QUOTA_LUA: &str = r#"
local rl_key = KEYS[1]
local mo_key = KEYS[2]
local rpm_limit = tonumber(ARGV[1])
local mo_limit = tonumber(ARGV[2])
local rl_ttl = tonumber(ARGV[3])
local mo_ttl = tonumber(ARGV[4])
local window_left = tonumber(ARGV[5])

local rpm_cur = tonumber(redis.call("GET", rl_key) or "0")
local mo_cur = tonumber(redis.call("GET", mo_key) or "0")

if rpm_cur >= rpm_limit then
    return {0, 1, rpm_cur, mo_cur, window_left}
end

if mo_cur >= mo_limit then
    return {0, 2, rpm_cur, mo_cur, 3600}
end

rpm_cur = redis.call("INCR", rl_key)
if rpm_cur == 1 then
    redis.call("EXPIRE", rl_key, rl_ttl)
end

mo_cur = redis.call("INCR", mo_key)
if mo_cur == 1 then
    redis.call("EXPIRE", mo_key, mo_ttl)
end

return {1, 0, rpm_cur, mo_cur, 0}
"#;

#[derive(Clone, Debug, Serialize)]
pub struct QuotaDecision {
    pub allowed: bool,
    pub block_reason: Option<&'static str>,
    pub plan_key: String,
    pub rpm_limit: i32,
    pub rpm_used: i64,
    pub rpm_remaining: i64,
    pub monthly_limit: i64,
    pub monthly_used: i64,
    pub retry_after_seconds: u64,
}

pub async fn check_and_consume(
    snapshot: &EnvironmentSnapshot,
    tenant_id: &str,
    plan: &str,
) -> laravel::Result<QuotaDecision> {
    let plan_lower = plan.trim().to_lowercase();
    let quota = snapshot
        .quotas
        .get(&plan_lower)
        .cloned()
        .unwrap_or_else(|| SnapshotQuota {
            plan_key: plan_lower.clone(),
            requests_per_minute: DEFAULT_RPM,
            monthly_quota: DEFAULT_MONTHLY_QUOTA,
        });

    let now = laravel::now();
    let epoch_minute = now.timestamp().as_second() / 60;
    let month_bucket = now.format("%Y-%m");

    let rl_key = format!(
        "flagforge:rl:{}:{}:{}",
        snapshot.environment_id, tenant_id, epoch_minute
    );
    let mo_key = format!(
        "flagforge:quota:{}:{}:{}",
        snapshot.environment_id, tenant_id, month_bucket
    );

    if laravel::config().app.env != laravel::config::app::Environment::Testing
        && let Ok(conn) = redis::default_connection()
    {
        let reply: laravel::Result<Vec<i64>> = conn
            .eval(ATOMIC_QUOTA_LUA)
            .key(&rl_key)
            .key(&mo_key)
            .arg(quota.requests_per_minute)
            .arg(quota.monthly_quota)
            .arg(120)
            .arg(35 * 24 * 3600)
            // Fixed one-minute window: blocked callers may retry when the minute rolls over.
            .arg(60 - now.timestamp().as_second().rem_euclid(60))
            .await;

        if let Ok(vals) = reply
            && vals.len() == 5
        {
            let allowed = vals[0] == 1;
            let block_reason = match vals[1] {
                1 => Some("rate_limit_exceeded"),
                2 => Some("monthly_quota_exceeded"),
                _ => None,
            };
            let rpm_used = vals[2];
            let monthly_used = vals[3];
            let retry_after = vals[4].max(0) as u64;

            return Ok(QuotaDecision {
                allowed,
                block_reason,
                plan_key: quota.plan_key,
                rpm_limit: quota.requests_per_minute,
                rpm_used,
                rpm_remaining: (i64::from(quota.requests_per_minute) - rpm_used).max(0),
                monthly_limit: quota.monthly_quota,
                monthly_used,
                retry_after_seconds: retry_after,
            });
        }
    }

    check_and_consume_via_cache(&rl_key, &mo_key, &quota).await
}

async fn check_and_consume_via_cache(
    rl_key: &str,
    mo_key: &str,
    quota: &SnapshotQuota,
) -> laravel::Result<QuotaDecision> {
    let rpm_cur: i64 = cache::get(rl_key).await?.unwrap_or(0);
    let mo_cur: i64 = cache::get(mo_key).await?.unwrap_or(0);

    if rpm_cur >= i64::from(quota.requests_per_minute) {
        return Ok(QuotaDecision {
            allowed: false,
            block_reason: Some("rate_limit_exceeded"),
            plan_key: quota.plan_key.clone(),
            rpm_limit: quota.requests_per_minute,
            rpm_used: rpm_cur,
            rpm_remaining: 0,
            monthly_limit: quota.monthly_quota,
            monthly_used: mo_cur,
            retry_after_seconds: 60,
        });
    }

    if mo_cur >= quota.monthly_quota {
        return Ok(QuotaDecision {
            allowed: false,
            block_reason: Some("monthly_quota_exceeded"),
            plan_key: quota.plan_key.clone(),
            rpm_limit: quota.requests_per_minute,
            rpm_used: rpm_cur,
            rpm_remaining: (i64::from(quota.requests_per_minute) - rpm_cur).max(0),
            monthly_limit: quota.monthly_quota,
            monthly_used: mo_cur,
            retry_after_seconds: 3600,
        });
    }

    let rpm_next = cache::increment_or_add(rl_key, 1, 2.minutes()).await?;
    let mo_next = cache::increment_or_add(mo_key, 1, 35.days()).await?;

    Ok(QuotaDecision {
        allowed: true,
        block_reason: None,
        plan_key: quota.plan_key.clone(),
        rpm_limit: quota.requests_per_minute,
        rpm_used: rpm_next,
        rpm_remaining: (i64::from(quota.requests_per_minute) - rpm_next).max(0),
        monthly_limit: quota.monthly_quota,
        monthly_used: mo_next,
        retry_after_seconds: 0,
    })
}
