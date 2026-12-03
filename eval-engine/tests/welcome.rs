use laravel::testing::prelude::*;

#[laravel::test]
async fn headless_engine_does_not_expose_starter_welcome_page(app: Application) {
    app.get("/").await.assert_not_found();
}
