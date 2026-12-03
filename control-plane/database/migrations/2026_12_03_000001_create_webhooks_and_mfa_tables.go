package migrations

import (
	"context"

	"go.laravel.com/db"
	"go.laravel.com/schema"
)

func createWebhooksAndMfaTables(ctx context.Context) error {
	if err := schema.Create(ctx, "project_webhooks", func(table *schema.Blueprint) {
		table.ID()
		table.ForeignID("project_id").Constrained().CascadeOnDelete()
		table.String("name")
		table.String("url")
		table.Text("secret_encrypted")
		table.String("secret_prefix")
		table.JSON("events_json")
		table.Boolean("enabled").Default(true)
		table.Integer("last_status_code").Nullable()
		table.Timestamp("last_delivered_at").Nullable()
		table.Timestamps()

		table.Index("project_id", "enabled")
	}); err != nil {
		return err
	}

	return schema.Create(ctx, "user_mfa", func(table *schema.Blueprint) {
		table.ID()
		table.ForeignID("user_id").Unique().Constrained().CascadeOnDelete()
		table.Text("secret_encrypted")
		table.JSON("recovery_codes_json")
		table.Boolean("enabled").Default(false)
		table.Timestamp("confirmed_at").Nullable()
		table.Timestamps()
	})
}

var _ = db.Migration{}
