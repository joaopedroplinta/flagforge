package models

import "time"

type EvaluationMetric struct {
	ID            int64     `json:"id"`
	EnvironmentID int64     `json:"environment_id"`
	FlagKey       string    `json:"flag_key"`
	Variation     string    `json:"variation"`
	TenantID      string    `json:"tenant_id"`
	PlanKey       string    `json:"plan_key"`
	BucketHour    time.Time `json:"bucket_hour"`
	HitCount      int64     `json:"hit_count" db:",default"`
	BlockedCount  int64     `json:"blocked_count" db:",default"`
	ErrorCount    int64     `json:"error_count" db:",default"`
	CreatedAt     time.Time `json:"created_at"`
	UpdatedAt     time.Time `json:"updated_at"`
}
