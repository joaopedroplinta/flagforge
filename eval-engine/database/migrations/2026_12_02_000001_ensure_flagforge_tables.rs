use laravel::db::AnyTransaction;

pub async fn migrate(tx: &mut AnyTransaction<'_>) -> laravel::Result<()> {
    if !tx.schema().has_table("projects").await? {
        tx.schema()
            .create("projects", |table| {
                table.id();
                table.foreign_id("user_id").constrained().cascade_on_delete();
                table.string("name").length(120);
                table.string("slug").length(80).unique();
                table.string("description").length(500).nullable();
                table.timestamps();
            })
            .await?;
    }

    if !tx.schema().has_table("environments").await? {
        tx.schema()
            .create("environments", |table| {
                table.id();
                table
                    .foreign_id("project_id")
                    .constrained()
                    .cascade_on_delete();
                table.string("name").length(80);
                table.string("key").length(40);
                table.string("api_key_prefix").length(32);
                table.string("api_key_hash").length(64).unique();
                table.big_integer("snapshot_version").default(1);
                table.timestamps();
                table.unique(["project_id", "key"]);
            })
            .await?;
    }

    if !tx.schema().has_table("feature_flags").await? {
        tx.schema()
            .create("feature_flags", |table| {
                table.id();
                table
                    .foreign_id("environment_id")
                    .constrained()
                    .cascade_on_delete();
                table.string("key").length(80);
                table.string("name").length(120);
                table.string("description").length(500).nullable();
                table.string("kind").length(24).default("boolean");
                table.boolean("enabled").default(false);
                table.string("default_variation").length(64).default("false");
                table.integer("rollout_percent").default(0);
                table.jsonb("variations_json").default("[]");
                table.jsonb("rules_json").default("[]");
                table.timestamps();
                table.unique(["environment_id", "key"]);
            })
            .await?;
    }

    if !tx.schema().has_table("plan_quotas").await? {
        tx.schema()
            .create("plan_quotas", |table| {
                table.id();
                table
                    .foreign_id("environment_id")
                    .constrained()
                    .cascade_on_delete();
                table.string("plan_key").length(40);
                table.integer("requests_per_minute").default(60);
                table.big_integer("monthly_quota").default(10000);
                table.timestamps();
                table.unique(["environment_id", "plan_key"]);
            })
            .await?;
    }

    if !tx.schema().has_table("evaluation_metrics").await? {
        tx.schema()
            .create("evaluation_metrics", |table| {
                table.id();
                table
                    .foreign_id("environment_id")
                    .constrained()
                    .cascade_on_delete();
                table.string("flag_key").length(80);
                table.string("variation").length(64);
                table.string("tenant_id").length(80);
                table.string("plan_key").length(40);
                table.timestamp("bucket_hour");
                table.big_integer("hit_count").default(0);
                table.big_integer("blocked_count").default(0);
                table.big_integer("error_count").default(0);
                table.timestamps();
                table
                    .unique([
                        "environment_id",
                        "flag_key",
                        "variation",
                        "tenant_id",
                        "bucket_hour",
                    ])
                    .name("eval_metrics_bucket_unique");
            })
            .await?;
    }

    Ok(())
}
