package models

import (
	"time"

	"go.laravel.com/db"
)

type ProjectWebhook struct {
	ID              int64             `json:"id" db:",primary"`
	ProjectID       int64             `json:"project_id"`
	Name            string            `json:"name"`
	URL             string            `json:"url"`
	SecretEncrypted string            `json:"-"`
	SecretPrefix    string            `json:"secret_prefix"`
	EventsJSON      db.JSON[[]string] `json:"events_json"`
	Enabled         bool              `json:"enabled"`
	LastStatusCode  *int              `json:"last_status_code"`
	LastDeliveredAt *time.Time        `json:"last_delivered_at"`
	CreatedAt       time.Time         `json:"created_at"`
	UpdatedAt       time.Time         `json:"updated_at"`
}

func (ProjectWebhook) TableName() string {
	return "project_webhooks"
}
