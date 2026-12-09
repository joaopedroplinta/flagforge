use std::collections::HashMap;
use std::sync::{Arc, Once, OnceLock, RwLock};
use std::time::{Duration, Instant};

use laravel::db::{self, col};
use laravel::prelude::*;
use laravel::redis;
use laravel::stream::StreamExt;
use serde::{Deserialize, Serialize};
use sha2::{Digest, Sha256};

const SNAPSHOT_KEY_PREFIX: &str = "flagforge:env:hash:";
const SNAPSHOT_INVALIDATE_CHANNEL: &str = "flagforge:snapshots:invalidated";
const L1_SAFETY_TTL: Duration = Duration::from_secs(30);

struct L1Entry {
    snapshot: Arc<EnvironmentSnapshot>,
    expires_at: Instant,
}

#[derive(Deserialize)]
struct InvalidationEvent {
    hash: String,
}

static L1_CACHE: OnceLock<RwLock<HashMap<String, L1Entry>>> = OnceLock::new();
static PUBSUB_STARTED: Once = Once::new();

fn l1_cache() -> &'static RwLock<HashMap<String, L1Entry>> {
    L1_CACHE.get_or_init(|| RwLock::new(HashMap::new()))
}

pub fn invalidate_l1(api_key_hash: &str) {
    if let Ok(mut guard) = l1_cache().write() {
        guard.remove(api_key_hash);
    }
}

fn read_l1(api_key_hash: &str) -> Option<Arc<EnvironmentSnapshot>> {
    let now = Instant::now();
    let guard = l1_cache().read().ok()?;
    let entry = guard.get(api_key_hash)?;
    if entry.expires_at > now {
        Some(Arc::clone(&entry.snapshot))
    } else {
        None
    }
}

fn write_l1(api_key_hash: &str, snapshot: Arc<EnvironmentSnapshot>) {
    if let Ok(mut guard) = l1_cache().write() {
        guard.insert(
            api_key_hash.to_owned(),
            L1Entry {
                snapshot,
                expires_at: Instant::now() + L1_SAFETY_TTL,
            },
        );
    }
}

fn ensure_pubsub_listener() {
    PUBSUB_STARTED.call_once(|| {
        laravel::task::spawn(async {
            loop {
                match redis::default_connection() {
                    Ok(conn) => match conn.subscribe(SNAPSHOT_INVALIDATE_CHANNEL).await {
                        Ok(mut stream) => {
                            while let Some(message) = stream.next().await {
                                if let Ok(event) = message.json::<InvalidationEvent>() {
                                    invalidate_l1(&event.hash);
                                }
                            }
                        }
                        Err(err) => {
                            tracing::warn!(
                                error = %err,
                                "failed to subscribe to snapshot invalidation channel"
                            );
                        }
                    },
                    Err(err) => {
                        tracing::warn!(
                            error = %err,
                            "redis default connection unavailable for L1 invalidation"
                        );
                    }
                }
                tokio::time::sleep(Duration::from_secs(2)).await;
            }
        });
    });
}

pub struct LoadedSnapshot {
    pub snapshot: Arc<EnvironmentSnapshot>,
    pub cache_layer: &'static str,
}

#[derive(Clone, Debug, Serialize, Deserialize)]
pub struct Variation {
    pub key: String,
    pub label: String,
    pub weight: i32,
}

#[derive(Clone, Debug, Serialize, Deserialize)]
pub struct TargetingRule {
    pub id: String,
    pub description: String,
    pub attribute: String,
    pub operator: String,
    pub values: Vec<String>,
    pub variation: String,
    pub rollout_percent: i32,
}

#[derive(Clone, Debug, Serialize, Deserialize)]
pub struct SnapshotFlag {
    pub id: i64,
    pub key: String,
    pub kind: String,
    pub enabled: bool,
    pub default_variation: String,
    pub rollout_percent: i32,
    #[serde(default)]
    pub variations: Vec<Variation>,
    #[serde(default)]
    pub rules: Vec<TargetingRule>,
}

#[derive(Clone, Debug, Serialize, Deserialize)]
pub struct SnapshotQuota {
    pub plan_key: String,
    pub requests_per_minute: i32,
    pub monthly_quota: i64,
}

#[derive(Clone, Debug, Serialize, Deserialize)]
pub struct EnvironmentSnapshot {
    pub environment_id: i64,
    pub project_id: i64,
    pub project_slug: String,
    pub environment_key: String,
    pub snapshot_version: i64,
    pub flags: HashMap<String, SnapshotFlag>,
    pub quotas: HashMap<String, SnapshotQuota>,
}

#[derive(db::FromRow)]
struct EnvRow {
    id: i64,
    project_id: i64,
    project_slug: String,
    key: String,
    snapshot_version: i64,
}

#[derive(db::FromRow)]
struct FlagRow {
    id: i64,
    key: String,
    kind: String,
    enabled: bool,
    default_variation: String,
    rollout_percent: i32,
    variations_json: serde_json::Value,
    rules_json: serde_json::Value,
}

#[derive(db::FromRow)]
struct QuotaRow {
    plan_key: String,
    requests_per_minute: i32,
    monthly_quota: i64,
}

pub fn hash_api_key(raw: &str) -> String {
    let digest = Sha256::digest(raw.as_bytes());
    hex::encode(digest)
}

pub async fn load_snapshot(api_key_hash: &str) -> laravel::Result<Option<LoadedSnapshot>> {
    let use_cache = laravel::config().app.env != laravel::config::app::Environment::Testing;

    if use_cache {
        ensure_pubsub_listener();

        if let Some(snapshot) = read_l1(api_key_hash) {
            return Ok(Some(LoadedSnapshot {
                snapshot,
                cache_layer: "l1",
            }));
        }
    }

    let redis_key = format!("{SNAPSHOT_KEY_PREFIX}{api_key_hash}");

    if use_cache
        && let Ok(Some(raw)) = redis::get(&redis_key).await
        && let Ok(snapshot) = serde_json::from_str::<EnvironmentSnapshot>(&raw)
    {
        let arc = Arc::new(snapshot);
        write_l1(api_key_hash, Arc::clone(&arc));
        return Ok(Some(LoadedSnapshot {
            snapshot: arc,
            cache_layer: "redis",
        }));
    }

    let Some(snapshot) = load_snapshot_from_db(api_key_hash).await? else {
        return Ok(None);
    };

    if use_cache
        && let Ok(serialized) = serde_json::to_string(&snapshot)
    {
        let _ = redis::set_ex(&redis_key, serialized, 5.minutes()).await;
    }

    let arc = Arc::new(snapshot);
    if use_cache {
        write_l1(api_key_hash, Arc::clone(&arc));
    }

    Ok(Some(LoadedSnapshot {
        snapshot: arc,
        cache_layer: "postgres",
    }))
}

async fn load_snapshot_from_db(api_key_hash: &str) -> laravel::Result<Option<EnvironmentSnapshot>> {
    let env_row: Option<EnvRow> = db::table("environments as e")
        .join("projects as p", col("p.id").eq(col("e.project_id")))
        .select([
            "e.id",
            "e.project_id",
            "p.slug as project_slug",
            "e.key",
            "e.snapshot_version",
        ])
        .filter(col("e.api_key_hash").eq(api_key_hash))
        .first()
        .await?;

    let Some(env) = env_row else {
        return Ok(None);
    };

    let flag_rows: Vec<FlagRow> = db::table("feature_flags")
        .select([
            "id",
            "key",
            "kind",
            "enabled",
            "default_variation",
            "rollout_percent",
            "variations_json",
            "rules_json",
        ])
        .filter(col("environment_id").eq(env.id))
        .get()
        .await?;

    let quota_rows: Vec<QuotaRow> = db::table("plan_quotas")
        .select(["plan_key", "requests_per_minute", "monthly_quota"])
        .filter(col("environment_id").eq(env.id))
        .get()
        .await?;

    let mut flags = HashMap::with_capacity(flag_rows.len());
    for row in flag_rows {
        let variations = serde_json::from_value(row.variations_json).unwrap_or_default();
        let rules = serde_json::from_value(row.rules_json).unwrap_or_default();

        flags.insert(
            row.key.clone(),
            SnapshotFlag {
                id: row.id,
                key: row.key,
                kind: row.kind,
                enabled: row.enabled,
                default_variation: row.default_variation,
                rollout_percent: row.rollout_percent,
                variations,
                rules,
            },
        );
    }

    let mut quotas = HashMap::with_capacity(quota_rows.len());
    for row in quota_rows {
        quotas.insert(
            row.plan_key.clone(),
            SnapshotQuota {
                plan_key: row.plan_key,
                requests_per_minute: row.requests_per_minute,
                monthly_quota: row.monthly_quota,
            },
        );
    }

    Ok(Some(EnvironmentSnapshot {
        environment_id: env.id,
        project_id: env.project_id,
        project_slug: env.project_slug,
        environment_key: env.key,
        snapshot_version: env.snapshot_version,
        flags,
        quotas,
    }))
}
