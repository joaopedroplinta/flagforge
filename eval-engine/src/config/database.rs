use std::time::Duration;

use laravel::config::database::{ConnectionConfig, Database};
use laravel::config::{self, Env};

const DEFAULT_STATEMENT_TIMEOUT_MS: u64 = 5_000;

#[config::section]
fn database(env: &Env) -> Database {
    let mut database = Database::from_env(env);

    // Require explicit DATABASE_URL (no hardcoded cleartext credentials fallback).
    let raw_url = env
        .get::<String>("DATABASE_URL")
        .map(|s| s.trim().to_string())
        .filter(|s| !s.is_empty())
        .expect("DATABASE_URL must be configured explicitly for the evaluation engine");

    let timeout_ms = env
        .get::<u64>("DB_STATEMENT_TIMEOUT_MS")
        .filter(|ms| (500..=60_000).contains(ms))
        .unwrap_or(DEFAULT_STATEMENT_TIMEOUT_MS);

    let url = append_statement_timeout(&raw_url, timeout_ms);

    database
        .add_connection(
            "postgres",
            ConnectionConfig::new(url)
                .acquire_timeout(Duration::from_secs(5))
                .idle_timeout(Duration::from_secs(300)),
        )
        .apply_env(env);

    database
}

fn append_statement_timeout(url: &str, timeout_ms: u64) -> String {
    if url.contains("statement_timeout") {
        return url.to_string();
    }
    let sep = if url.contains('?') { '&' } else { '?' };
    format!("{url}{sep}options=-c%20statement_timeout%3D{timeout_ms}")
}
