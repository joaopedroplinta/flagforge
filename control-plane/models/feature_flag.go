package models

import (
	"time"

	"go.laravel.com/db"
)

type FlagKind string

const (
	FlagKindBoolean      FlagKind = "boolean"
	FlagKindMultivariate FlagKind = "multivariate"
)

type RuleOperator string

const (
	RuleOpEq       RuleOperator = "eq"
	RuleOpNeq      RuleOperator = "neq"
	RuleOpIn       RuleOperator = "in"
	RuleOpContains RuleOperator = "contains"
)

type Variation struct {
	Key    string `json:"key"`
	Label  string `json:"label"`
	Weight int    `json:"weight"`
}

type TargetingRule struct {
	ID             string       `json:"id"`
	Description    string       `json:"description"`
	Attribute      string       `json:"attribute"`
	Operator       RuleOperator `json:"operator"`
	Values         []string     `json:"values"`
	Variation      string       `json:"variation"`
	RolloutPercent int          `json:"rollout_percent"`
}

type FeatureFlag struct {
	ID               int64                    `json:"id"`
	EnvironmentID    int64                    `json:"environment_id"`
	Key              string                   `json:"key"`
	Name             string                   `json:"name"`
	Description      *string                  `json:"description"`
	Kind             FlagKind                 `json:"kind" db:",default"`
	Enabled          bool                     `json:"enabled"`
	DefaultVariation string                   `json:"default_variation"`
	RolloutPercent   int                      `json:"rollout_percent"`
	VariationsJSON   db.JSON[[]Variation]     `json:"variations_json" db:"variations_json"`
	RulesJSON        db.JSON[[]TargetingRule] `json:"rules_json" db:"rules_json"`
	CreatedAt        time.Time                `json:"created_at"`
	UpdatedAt        time.Time                `json:"updated_at"`

	Environment      *Environment      `json:"environment,omitzero" model:"belongs_to"`
	RolloutSchedules []RolloutSchedule `json:"rollout_schedules,omitzero" model:"has_many"`
}

type FlagSnapshotState struct {
	Name             string          `json:"name"`
	Description      *string         `json:"description"`
	Kind             FlagKind        `json:"kind"`
	Enabled          bool            `json:"enabled"`
	DefaultVariation string          `json:"default_variation"`
	RolloutPercent   int             `json:"rollout_percent"`
	Variations       []Variation     `json:"variations"`
	Rules            []TargetingRule `json:"rules"`
}

func (f FeatureFlag) SnapshotState() FlagSnapshotState {
	variations := f.VariationsJSON.V
	if variations == nil {
		variations = []Variation{}
	}

	rules := f.RulesJSON.V
	if rules == nil {
		rules = []TargetingRule{}
	}

	return FlagSnapshotState{
		Name:             f.Name,
		Description:      f.Description,
		Kind:             f.Kind,
		Enabled:          f.Enabled,
		DefaultVariation: f.DefaultVariation,
		RolloutPercent:   f.RolloutPercent,
		Variations:       variations,
		Rules:            rules,
	}
}
