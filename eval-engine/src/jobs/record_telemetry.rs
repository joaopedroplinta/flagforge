use laravel::db;
use laravel::queue::{Queueable, job};
use laravel::time::Timestamp;

#[derive(Queueable)]
pub struct RecordTelemetry {
    pub environment_id: i64,
    pub flag_key: String,
    pub variation: String,
    pub tenant_id: String,
    pub plan_key: String,
    pub hit_delta: i64,
    pub blocked_delta: i64,
    pub error_delta: i64,
    pub bucket_hour_unix: i64,
}

#[job]
impl RecordTelemetry {
    pub async fn handle(self) -> laravel::Result<()> {
        let bucket_hour = Timestamp::from_second(self.bucket_hour_unix)?;
        let now = laravel::now().timestamp();

        let environment_id = self.environment_id;
        let flag_key = self.flag_key;
        let variation = self.variation;
        let tenant_id = self.tenant_id;
        let plan_key = self.plan_key;
        let hit_delta = self.hit_delta;
        let blocked_delta = self.blocked_delta;
        let error_delta = self.error_delta;

        db::query!(
            "INSERT INTO evaluation_metrics
                (environment_id, flag_key, variation, tenant_id, plan_key, bucket_hour, hit_count, blocked_count, error_count, created_at, updated_at)
             VALUES
                ({environment_id}, {flag_key}, {variation}, {tenant_id}, {plan_key}, {bucket_hour}, {hit_delta}, {blocked_delta}, {error_delta}, {now}, {now})
             ON CONFLICT (environment_id, flag_key, variation, tenant_id, bucket_hour)
             DO UPDATE SET
                hit_count = evaluation_metrics.hit_count + EXCLUDED.hit_count,
                blocked_count = evaluation_metrics.blocked_count + EXCLUDED.blocked_count,
                error_count = evaluation_metrics.error_count + EXCLUDED.error_count,
                updated_at = EXCLUDED.updated_at"
        )
        .insert()
        .await?;

        Ok(())
    }
}
