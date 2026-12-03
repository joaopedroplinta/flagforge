package models

import (
	"time"

	"go.laravel.com/db"
)

type AuditLog struct {
	ID            int64                   `json:"id"`
	ProjectID     int64                   `json:"project_id"`
	EnvironmentID *int64                  `json:"environment_id"`
	UserID        *int64                  `json:"user_id"`
	Action        string                  `json:"action"`
	TargetType    string                  `json:"target_type"`
	TargetID      int64                   `json:"target_id"`
	Summary       string                  `json:"summary"`
	BeforeJSON    *db.JSON[map[string]any] `json:"before_json" db:"before_json"`
	AfterJSON     *db.JSON[map[string]any] `json:"after_json" db:"after_json"`
	CreatedAt     time.Time               `json:"created_at"`

	User *User `json:"user,omitzero" model:"belongs_to"`
}
