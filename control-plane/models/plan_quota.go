package models

import "time"

type PlanQuota struct {
	ID                int64     `json:"id"`
	EnvironmentID     int64     `json:"environment_id"`
	PlanKey           string    `json:"plan_key"`
	RequestsPerMinute int       `json:"requests_per_minute"`
	MonthlyQuota      int64     `json:"monthly_quota"`
	CreatedAt         time.Time `json:"created_at"`
	UpdatedAt         time.Time `json:"updated_at"`

	Environment *Environment `json:"environment,omitzero" model:"belongs_to"`
}
