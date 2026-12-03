use laravel::Application;
use laravel::foundation::ApplicationBuilder;

use crate::routes;

pub fn configure() -> ApplicationBuilder {
    Application::configure()
        .with_migrations(laravel::db::migrations!("database/migrations"))
        .with_schema(laravel::db::schema!("database/schema"))
        .with_routing(|routing, _| {
            routing
                .api(routes::api::routes)
                .channels(routes::channels::routes)
                .health("/up");
        })
        .with_middleware(|middleware, _| {
            // Explicit trusted-proxy boundary: empty by default so spoofed
            // X-Forwarded-* headers are ignored unless exact proxy CIDRs are configured.
            let proxies: Vec<String> = std::env::var("TRUSTED_PROXIES")
                .unwrap_or_default()
                .split(',')
                .map(str::trim)
                .filter(|s| !s.is_empty() && *s != "*")
                .map(ToOwned::to_owned)
                .collect();

            middleware.trust_proxies(proxies);
        })
}

pub fn create() -> Application {
    configure().create()
}
