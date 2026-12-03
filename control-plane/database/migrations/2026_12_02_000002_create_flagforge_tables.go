package migrations

import (
	"context"

	"go.laravel.com/schema"
)

func createFlagForgeTables(ctx context.Context) error {
	if err := schema.Create(ctx, "projects", func(table *schema.Blueprint) {
		table.ID()
		table.ForeignID("user_id").Constrained().CascadeOnDelete()
		table.String("name").Length(120)
		table.String("slug").Length(80).Unique()
		table.String("description").Length(500).Nullable()
		table.Timestamps()

		table.Index("user_id", "created_at")
	}); err != nil {
		return err
	}

	if err := schema.Create(ctx, "environments", func(table *schema.Blueprint) {
		table.ID()
		table.ForeignID("project_id").Constrained().CascadeOnDelete()
		table.String("name").Length(80)
		table.String("key").Length(40)
		table.String("api_key_prefix").Length(32)
		table.String("api_key_hash").Length(64).Unique()
		table.BigInteger("snapshot_version").Default(1)
		table.Timestamps()

		table.Unique("project_id", "key")
	}); err != nil {
		return err
	}

	if err := schema.Create(ctx, "feature_flags", func(table *schema.Blueprint) {
		table.ID()
		table.ForeignID("environment_id").Constrained().CascadeOnDelete()
		table.String("key").Length(80)
		table.String("name").Length(120)
		table.String("description").Length(500).Nullable()
		table.String("kind").Length(24).Default("boolean")
		table.Boolean("enabled").Default(false)
		table.String("default_variation").Length(64).Default("false")
		table.Integer("rollout_percent").Default(0)
		table.JSONB("variations_json").Default("[]")
		table.JSONB("rules_json").Default("[]")
		table.Timestamps()

		table.Unique("environment_id", "key")
		table.Index("environment_id", "enabled")
	}); err != nil {
		return err
	}

	if err := schema.Create(ctx, "plan_quotas", func(table *schema.Blueprint) {
		table.ID()
		table.ForeignID("environment_id").Constrained().CascadeOnDelete()
		table.String("plan_key").Length(40)
		table.Integer("requests_per_minute").Default(60)
		table.BigInteger("monthly_quota").Default(10000)
		table.Timestamps()

		table.Unique("environment_id", "plan_key")
	}); err != nil {
		return err
	}

	if err := schema.Create(ctx, "audit_logs", func(table *schema.Blueprint) {
		table.ID()
		table.ForeignID("project_id").Constrained().CascadeOnDelete()
		table.ForeignID("environment_id").Nullable().Constrained().NullOnDelete()
		table.ForeignID("user_id").Nullable().Constrained().NullOnDelete()
		table.String("action").Length(64)
		table.String("target_type").Length(40)
		table.BigInteger("target_id")
		table.String("summary").Length(255)
		table.JSONB("before_json").Nullable()
		table.JSONB("after_json").Nullable()
		table.Timestamp("created_at").UseCurrent()

		table.Index("project_id", "created_at")
		table.Index("environment_id", "created_at")
	}); err != nil {
		return err
	}

	if err := schema.Create(ctx, "rollout_schedules", func(table *schema.Blueprint) {
		table.ID()
		table.ForeignID("feature_flag_id").Constrained().CascadeOnDelete()
		table.ForeignID("user_id").Constrained().CascadeOnDelete()
		table.String("workflow_run_id").Length(64).Nullable()
		table.String("status").Length(24).Default("running")
		table.JSONB("steps_json").Default("[]")
		table.Integer("interval_seconds").Default(30)
		table.Integer("current_step_index").Default(0)
		table.Integer("max_error_rate_percent").Default(5)
		table.Timestamp("started_at").UseCurrent()
		table.Timestamp("completed_at").Nullable()
		table.Timestamps()

		table.Index("feature_flag_id", "status")
	}); err != nil {
		return err
	}

	return schema.Create(ctx, "evaluation_metrics", func(table *schema.Blueprint) {
		table.ID()
		table.ForeignID("environment_id").Constrained().CascadeOnDelete()
		table.String("flag_key").Length(80)
		table.String("variation").Length(64)
		table.String("tenant_id").Length(80)
		table.String("plan_key").Length(40)
		table.Timestamp("bucket_hour")
		table.BigInteger("hit_count").Default(0)
		table.BigInteger("blocked_count").Default(0)
		table.BigInteger("error_count").Default(0)
		table.Timestamps()

		table.Unique("environment_id", "flag_key", "variation", "tenant_id", "bucket_hour").
			Name("eval_metrics_bucket_unique")
		table.Index("environment_id", "bucket_hour")
	})
}
