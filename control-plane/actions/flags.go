package actions

import (
	"context"
	"encoding/json"
	"fmt"
	"strings"

	"go.laravel.com/db"
	"go.laravel.com/model"

	"app/models"
)

type FlagInput struct {
	Key              string
	Name             string
	Description      *string
	Kind             models.FlagKind
	Enabled          bool
	DefaultVariation string
	RolloutPercent   int
	Variations       []models.Variation
	Rules            []models.TargetingRule
}

func CreateFlag(ctx context.Context, env *models.Environment, user *models.User, input FlagInput) (models.FeatureFlag, error) {
	variations, defaultVar := normalizeFlagVariations(input.Kind, input.Variations, input.DefaultVariation)
	rules := input.Rules
	if rules == nil {
		rules = []models.TargetingRule{}
	}

	flag := models.FeatureFlag{
		EnvironmentID:    env.ID,
		Key:              strings.ToLower(strings.TrimSpace(input.Key)),
		Name:             strings.TrimSpace(input.Name),
		Description:      input.Description,
		Kind:             input.Kind,
		Enabled:          input.Enabled,
		DefaultVariation: defaultVar,
		RolloutPercent:   clampPercent(input.RolloutPercent),
		VariationsJSON:   db.JSON[[]models.Variation]{V: variations},
		RulesJSON:        db.JSON[[]models.TargetingRule]{V: rules},
	}

	if err := db.Transaction(ctx, func(ctx context.Context) error {
		if err := model.Create(ctx, &flag); err != nil {
			return fmt.Errorf("create feature flag: %w", err)
		}

		envID := env.ID
		var uid *int64
		if user != nil {
			uid = &user.ID
		}

		return RecordAuditLog(
			ctx,
			env.ProjectID,
			&envID,
			uid,
			"flag.created",
			"feature_flag",
			flag.ID,
			fmt.Sprintf("Created flag %s in %s", flag.Key, env.Key),
			nil,
			flag.SnapshotState(),
		)
	}); err != nil {
		return models.FeatureFlag{}, err
	}

	if _, err := PublishEnvironmentSnapshot(ctx, env.ID); err != nil {
		return models.FeatureFlag{}, err
	}

	return flag, nil
}

func UpdateFlag(ctx context.Context, env *models.Environment, flag *models.FeatureFlag, user *models.User, input FlagInput) error {
	before := flag.SnapshotState()
	variations, defaultVar := normalizeFlagVariations(input.Kind, input.Variations, input.DefaultVariation)
	rules := input.Rules
	if rules == nil {
		rules = []models.TargetingRule{}
	}

	if err := db.Transaction(ctx, func(ctx context.Context) error {
		if err := model.Update(ctx, flag, db.Values{
			"name":              strings.TrimSpace(input.Name),
			"description":       input.Description,
			"kind":              input.Kind,
			"enabled":           input.Enabled,
			"default_variation": defaultVar,
			"rollout_percent":   clampPercent(input.RolloutPercent),
			"variations_json":   db.JSON[[]models.Variation]{V: variations},
			"rules_json":        db.JSON[[]models.TargetingRule]{V: rules},
		}); err != nil {
			return fmt.Errorf("update feature flag: %w", err)
		}

		envID := env.ID
		var uid *int64
		if user != nil {
			uid = &user.ID
		}

		return RecordAuditLog(
			ctx,
			env.ProjectID,
			&envID,
			uid,
			"flag.updated",
			"feature_flag",
			flag.ID,
			fmt.Sprintf("Updated flag %s (%d%% rollout, enabled=%t)", flag.Key, flag.RolloutPercent, flag.Enabled),
			before,
			flag.SnapshotState(),
		)
	}); err != nil {
		return err
	}

	_, err := PublishEnvironmentSnapshot(ctx, env.ID)
	if err == nil {
		DispatchProjectWebhooks(ctx, env.ProjectID, "flag.updated", map[string]any{
			"environment":     env.Key,
			"flag_key":        flag.Key,
			"enabled":         flag.Enabled,
			"rollout_percent": flag.RolloutPercent,
		})
	}
	return err
}

func ToggleFlag(ctx context.Context, env *models.Environment, flag *models.FeatureFlag, user *models.User) error {
	before := flag.SnapshotState()
	next := !flag.Enabled

	if err := db.Transaction(ctx, func(ctx context.Context) error {
		if err := model.Update(ctx, flag, db.Values{"enabled": next}); err != nil {
			return fmt.Errorf("toggle feature flag: %w", err)
		}

		envID := env.ID
		var uid *int64
		if user != nil {
			uid = &user.ID
		}

		verb := "Disabled"
		if next {
			verb = "Enabled"
		}

		return RecordAuditLog(
			ctx,
			env.ProjectID,
			&envID,
			uid,
			"flag.toggled",
			"feature_flag",
			flag.ID,
			fmt.Sprintf("%s flag %s in %s", verb, flag.Key, env.Key),
			before,
			flag.SnapshotState(),
		)
	}); err != nil {
		return err
	}

	_, err := PublishEnvironmentSnapshot(ctx, env.ID)
	if err == nil {
		DispatchProjectWebhooks(ctx, env.ProjectID, "flag.toggled", map[string]any{
			"environment": env.Key,
			"flag_key":    flag.Key,
			"enabled":     flag.Enabled,
		})
	}
	return err
}

func DeleteFlag(ctx context.Context, env *models.Environment, flag *models.FeatureFlag, user *models.User) error {
	before := flag.SnapshotState()

	if err := db.Transaction(ctx, func(ctx context.Context) error {
		if err := model.Delete(ctx, flag); err != nil {
			return fmt.Errorf("delete feature flag: %w", err)
		}

		envID := env.ID
		var uid *int64
		if user != nil {
			uid = &user.ID
		}

		return RecordAuditLog(
			ctx,
			env.ProjectID,
			&envID,
			uid,
			"flag.deleted",
			"feature_flag",
			flag.ID,
			fmt.Sprintf("Deleted flag %s from %s", flag.Key, env.Key),
			before,
			nil,
		)
	}); err != nil {
		return err
	}

	_, err := PublishEnvironmentSnapshot(ctx, env.ID)
	return err
}

func RollbackFlagFromAudit(
	ctx context.Context,
	env *models.Environment,
	flag *models.FeatureFlag,
	audit *models.AuditLog,
	user *models.User,
) error {
	var sourceMap map[string]any
	switch {
	case audit.BeforeJSON != nil:
		sourceMap = audit.BeforeJSON.V
	case audit.AfterJSON != nil:
		sourceMap = audit.AfterJSON.V
	default:
		return fmt.Errorf("audit log %d has no restorable snapshot", audit.ID)
	}

	raw, err := json.Marshal(sourceMap)
	if err != nil {
		return fmt.Errorf("encode audit snapshot: %w", err)
	}

	var restored models.FlagSnapshotState
	if err := json.Unmarshal(raw, &restored); err != nil {
		return fmt.Errorf("decode audit snapshot: %w", err)
	}

	before := flag.SnapshotState()
	variations, defaultVar := normalizeFlagVariations(restored.Kind, restored.Variations, restored.DefaultVariation)
	rules := restored.Rules
	if rules == nil {
		rules = []models.TargetingRule{}
	}

	if err := db.Transaction(ctx, func(ctx context.Context) error {
		if err := model.Update(ctx, flag, db.Values{
			"name":              restored.Name,
			"description":       restored.Description,
			"kind":              restored.Kind,
			"enabled":           restored.Enabled,
			"default_variation": defaultVar,
			"rollout_percent":   clampPercent(restored.RolloutPercent),
			"variations_json":   db.JSON[[]models.Variation]{V: variations},
			"rules_json":        db.JSON[[]models.TargetingRule]{V: rules},
		}); err != nil {
			return fmt.Errorf("rollback feature flag: %w", err)
		}

		envID := env.ID
		return RecordAuditLog(
			ctx,
			env.ProjectID,
			&envID,
			&user.ID,
			"flag.rolled_back",
			"feature_flag",
			flag.ID,
			fmt.Sprintf("Rolled back flag %s to audit #%d", flag.Key, audit.ID),
			before,
			flag.SnapshotState(),
		)
	}); err != nil {
		return err
	}

	_, err = PublishEnvironmentSnapshot(ctx, env.ID)
	return err
}

func PromoteFlag(
	ctx context.Context,
	sourceEnv *models.Environment,
	targetEnv *models.Environment,
	sourceFlag *models.FeatureFlag,
	user *models.User,
) (models.FeatureFlag, error) {
	if sourceEnv.ProjectID != targetEnv.ProjectID {
		return models.FeatureFlag{}, fmt.Errorf("cannot promote flag across different projects")
	}
	if sourceEnv.ID == targetEnv.ID {
		return models.FeatureFlag{}, fmt.Errorf("source and target environments must differ")
	}

	var result models.FeatureFlag
	if err := db.Transaction(ctx, func(ctx context.Context) error {
		existing, err := model.Query[models.FeatureFlag]().
			WhereEq("environment_id", targetEnv.ID).
			WhereEq("key", sourceFlag.Key).
			First(ctx)

		var uid *int64
		if user != nil {
			uid = &user.ID
		}
		targetEnvID := targetEnv.ID

		if err == nil {
			before := existing.SnapshotState()
			if err := model.Update(ctx, &existing, db.Values{
				"name":              sourceFlag.Name,
				"description":       sourceFlag.Description,
				"kind":              sourceFlag.Kind,
				"enabled":           sourceFlag.Enabled,
				"default_variation": sourceFlag.DefaultVariation,
				"rollout_percent":   sourceFlag.RolloutPercent,
				"variations_json":   sourceFlag.VariationsJSON,
				"rules_json":        sourceFlag.RulesJSON,
			}); err != nil {
				return fmt.Errorf("update promoted flag: %w", err)
			}
			result = existing
			return RecordAuditLog(
				ctx,
				targetEnv.ProjectID,
				&targetEnvID,
				uid,
				"flag.promoted",
				"feature_flag",
				existing.ID,
				fmt.Sprintf("Promoted flag %s from %s to %s", sourceFlag.Key, sourceEnv.Key, targetEnv.Key),
				before,
				existing.SnapshotState(),
			)
		}

		if !db.IsNotFound(err) {
			return fmt.Errorf("lookup target flag for promotion: %w", err)
		}

		created := models.FeatureFlag{
			EnvironmentID:    targetEnv.ID,
			Key:              sourceFlag.Key,
			Name:             sourceFlag.Name,
			Description:      sourceFlag.Description,
			Kind:             sourceFlag.Kind,
			Enabled:          sourceFlag.Enabled,
			DefaultVariation: sourceFlag.DefaultVariation,
			RolloutPercent:   sourceFlag.RolloutPercent,
			VariationsJSON:   sourceFlag.VariationsJSON,
			RulesJSON:        sourceFlag.RulesJSON,
		}
		if err := model.Create(ctx, &created); err != nil {
			return fmt.Errorf("create promoted flag: %w", err)
		}
		result = created
		return RecordAuditLog(
			ctx,
			targetEnv.ProjectID,
			&targetEnvID,
			uid,
			"flag.promoted",
			"feature_flag",
			created.ID,
			fmt.Sprintf("Promoted flag %s from %s to %s", sourceFlag.Key, sourceEnv.Key, targetEnv.Key),
			nil,
			created.SnapshotState(),
		)
	}); err != nil {
		return models.FeatureFlag{}, err
	}

	if _, err := PublishEnvironmentSnapshot(ctx, targetEnv.ID); err != nil {
		return models.FeatureFlag{}, err
	}

	DispatchProjectWebhooks(ctx, targetEnv.ProjectID, "flag.promoted", map[string]any{
		"source_environment": sourceEnv.Key,
		"target_environment": targetEnv.Key,
		"flag_key":           sourceFlag.Key,
		"enabled":            result.Enabled,
		"rollout_percent":    result.RolloutPercent,
	})

	return result, nil
}

func normalizeFlagVariations(kind models.FlagKind, variations []models.Variation, defaultVar string) ([]models.Variation, string) {
	if kind == models.FlagKindBoolean || len(variations) == 0 {
		defaults := []models.Variation{
			{Key: "true", Label: "Enabled", Weight: 100},
			{Key: "false", Label: "Disabled", Weight: 0},
		}
		if defaultVar != "true" && defaultVar != "false" {
			defaultVar = "false"
		}
		return defaults, defaultVar
	}

	if defaultVar == "" {
		defaultVar = variations[0].Key
	}

	return variations, defaultVar
}

func clampPercent(value int) int {
	if value < 0 {
		return 0
	}
	if value > 100 {
		return 100
	}
	return value
}
