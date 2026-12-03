package actions

import (
	"context"
	"encoding/json"
	"fmt"
	"time"

	"go.laravel.com/date"
	"go.laravel.com/db"
	"go.laravel.com/model"

	"app/models"
	"app/services"
)

type SnapshotFlag struct {
	ID               int64                  `json:"id"`
	Key              string                 `json:"key"`
	Kind             models.FlagKind        `json:"kind"`
	Enabled          bool                   `json:"enabled"`
	DefaultVariation string                 `json:"default_variation"`
	RolloutPercent   int                    `json:"rollout_percent"`
	Variations       []models.Variation     `json:"variations"`
	Rules            []models.TargetingRule `json:"rules"`
}

type SnapshotQuota struct {
	PlanKey           string `json:"plan_key"`
	RequestsPerMinute int    `json:"requests_per_minute"`
	MonthlyQuota      int64  `json:"monthly_quota"`
}

type EnvironmentSnapshot struct {
	EnvironmentID   int64                   `json:"environment_id"`
	ProjectID       int64                   `json:"project_id"`
	ProjectSlug     string                  `json:"project_slug"`
	EnvironmentKey  string                  `json:"environment_key"`
	SnapshotVersion int64                   `json:"snapshot_version"`
	UpdatedAt       time.Time               `json:"updated_at"`
	Flags           map[string]SnapshotFlag `json:"flags"`
	Quotas          map[string]SnapshotQuota `json:"quotas"`
}

func PublishEnvironmentSnapshot(ctx context.Context, environmentID int64) (EnvironmentSnapshot, error) {
	env, err := model.Query[models.Environment]().
		With("project").
		Find(ctx, environmentID)
	if err != nil {
		return EnvironmentSnapshot{}, fmt.Errorf("load environment for snapshot: %w", err)
	}

	nextVersion := env.SnapshotVersion + 1
	if err := model.Update(ctx, &env, db.Values{"snapshot_version": nextVersion}); err != nil {
		return EnvironmentSnapshot{}, fmt.Errorf("bump environment snapshot version: %w", err)
	}

	flags, err := model.Query[models.FeatureFlag]().
		WhereEq("environment_id", env.ID).
		OrderBy("key").
		Get(ctx)
	if err != nil {
		return EnvironmentSnapshot{}, fmt.Errorf("load environment flags: %w", err)
	}

	quotas, err := model.Query[models.PlanQuota]().
		WhereEq("environment_id", env.ID).
		OrderBy("plan_key").
		Get(ctx)
	if err != nil {
		return EnvironmentSnapshot{}, fmt.Errorf("load environment quotas: %w", err)
	}

	flagMap := make(map[string]SnapshotFlag, len(flags))
	for _, flag := range flags {
		variations := flag.VariationsJSON.V
		if variations == nil {
			variations = []models.Variation{}
		}
		rules := flag.RulesJSON.V
		if rules == nil {
			rules = []models.TargetingRule{}
		}

		flagMap[flag.Key] = SnapshotFlag{
			ID:               flag.ID,
			Key:              flag.Key,
			Kind:             flag.Kind,
			Enabled:          flag.Enabled,
			DefaultVariation: flag.DefaultVariation,
			RolloutPercent:   flag.RolloutPercent,
			Variations:       variations,
			Rules:            rules,
		}
	}

	quotaMap := make(map[string]SnapshotQuota, len(quotas))
	for _, q := range quotas {
		quotaMap[q.PlanKey] = SnapshotQuota{
			PlanKey:           q.PlanKey,
			RequestsPerMinute: q.RequestsPerMinute,
			MonthlyQuota:      q.MonthlyQuota,
		}
	}

	projectSlug := ""
	if env.Project != nil {
		projectSlug = env.Project.Slug
	}

	snapshot := EnvironmentSnapshot{
		EnvironmentID:   env.ID,
		ProjectID:       env.ProjectID,
		ProjectSlug:     projectSlug,
		EnvironmentKey:  env.Key,
		SnapshotVersion: nextVersion,
		UpdatedAt:       date.Now(ctx),
		Flags:           flagMap,
		Quotas:          quotaMap,
	}

	payload, err := json.Marshal(snapshot)
	if err != nil {
		return EnvironmentSnapshot{}, fmt.Errorf("marshal environment snapshot: %w", err)
	}

	if err := services.From(ctx).Snapshots.Publish(ctx, env.APIKeyHash, payload); err != nil {
		return EnvironmentSnapshot{}, err
	}

	return snapshot, nil
}
