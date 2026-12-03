use laravel::prelude::*;

use crate::http::handlers::evaluations;

pub fn routes(route: &mut Router) {
    route.prefix("/v1").group(|route| {
        route.get("/health", evaluations::health);
        route.post("/evaluate", evaluations::evaluate);
        route.post("/evaluate/batch", evaluations::evaluate_batch);
        route.post("/telemetry/error", evaluations::report_error);
    });
}
