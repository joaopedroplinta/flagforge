package models

import "time"

type Environment struct {
	ID              int64     `json:"id"`
	ProjectID       int64     `json:"project_id"`
	Name            string    `json:"name"`
	Key             string    `json:"key"`
	APIKeyPrefix    string    `json:"api_key_prefix"`
	APIKeyHash      string    `json:"-"`
	SnapshotVersion int64     `json:"snapshot_version" db:",default"`
	CreatedAt       time.Time `json:"created_at"`
	UpdatedAt       time.Time `json:"updated_at"`

	Project      *Project      `json:"project,omitzero" model:"belongs_to"`
	FeatureFlags []FeatureFlag `json:"feature_flags,omitzero" model:"has_many"`
	PlanQuotas   []PlanQuota   `json:"plan_quotas,omitzero" model:"has_many"`
}
