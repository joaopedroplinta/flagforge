use laravel::config::cors::{Allowed, Cors};
use laravel::config::{self, Env};
use laravel::time::ToSpan;

#[config::section]
fn cors(env: &Env) -> Cors {
    let raw_origins: String = env
        .get("CORS_ALLOWED_ORIGINS")
        .unwrap_or_else(|| "http://127.0.0.1:8000,http://localhost:8000".to_owned());

    let origins: Vec<String> = raw_origins
        .split(',')
        .map(str::trim)
        .filter(|s| !s.is_empty())
        .map(ToOwned::to_owned)
        .collect();

    let exposed = [
        "x-ratelimit-limit",
        "x-ratelimit-remaining",
        "x-quota-limit",
        "x-quota-used",
        "x-snapshot-version",
        "retry-after",
    ]
    .into_iter()
    .filter_map(|h| h.parse().ok())
    .collect();

    Cors {
        paths: vec!["api/*".to_owned()],
        methods: Allowed::only(["GET", "POST", "OPTIONS"]),
        origins: Allowed::only(origins),
        origin_patterns: Vec::new(),
        headers: Allowed::only(["accept", "authorization", "content-type", "x-api-key"]),
        exposed_headers: exposed,
        max_age: Some(600.seconds().into()),
        credentials: false,
    }
}
