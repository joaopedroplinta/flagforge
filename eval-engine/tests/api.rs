use laravel::testing::prelude::*;

#[laravel::test]
async fn version_disclosure_endpoint_is_not_exposed(app: Application) {
    app.get("/api/version").await.assert_not_found();
}

#[laravel::test]
async fn health_endpoint_is_reachable(app: Application) {
    app.get("/api/v1/health")
        .await
        .assert_ok()
        .assert_json(json!({ "status": "ok", "service": "flagforge-eval-engine" }));
}
