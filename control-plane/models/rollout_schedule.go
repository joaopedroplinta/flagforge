package models

import (
	"time"

	"go.laravel.com/db"
	"go.laravel.com/workflow"
)

type RolloutStatus string

const (
	RolloutStatusRunning   RolloutStatus = "running"
	RolloutStatusCompleted RolloutStatus = "completed"
	RolloutStatusAborted   RolloutStatus = "aborted"
	RolloutStatusCancelled RolloutStatus = "cancelled"
)

type RolloutSchedule struct {
	ID                  int64           `json:"id"`
	FeatureFlagID       int64           `json:"feature_flag_id"`
	UserID              int64           `json:"user_id"`
	WorkflowRunID       *workflow.RunID `json:"workflow_run_id"`
	Status              RolloutStatus   `json:"status" db:",default"`
	StepsJSON           db.JSON[[]int]  `json:"steps_json" db:"steps_json"`
	IntervalSeconds     int             `json:"interval_seconds"`
	CurrentStepIndex    int             `json:"current_step_index"`
	MaxErrorRatePercent int             `json:"max_error_rate_percent"`
	StartedAt           time.Time       `json:"started_at"`
	CompletedAt         *time.Time      `json:"completed_at"`
	CreatedAt           time.Time       `json:"created_at"`
	UpdatedAt           time.Time       `json:"updated_at"`

	FeatureFlag *FeatureFlag `json:"feature_flag,omitzero" model:"belongs_to"`
}
