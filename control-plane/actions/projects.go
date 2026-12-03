package actions

import (
	"context"
	"fmt"
	"strings"

	"go.laravel.com/db"
	"go.laravel.com/model"

	"app/models"
	"app/services"
)

type CreatedProjectResult struct {
	Project      models.Project
	Environments []models.Environment
	RawAPIKeys   map[string]string
}

var defaultEnvironments = []struct {
	Key  string
	Name string
}{
	{Key: "prod", Name: "Production"},
	{Key: "staging", Name: "Staging"},
	{Key: "dev", Name: "Development"},
}

var defaultPlanQuotas = []struct {
	PlanKey string
	RPM     int
	Monthly int64
}{
	{PlanKey: "free", RPM: 20, Monthly: 1000},
	{PlanKey: "pro", RPM: 300, Monthly: 50000},
	{PlanKey: "enterprise", RPM: 5000, Monthly: 1000000},
}

func CreateProjectWithDefaults(
	ctx context.Context,
	user *models.User,
	name string,
	slug string,
	description *string,
) (CreatedProjectResult, error) {
	result := CreatedProjectResult{
		RawAPIKeys: make(map[string]string, len(defaultEnvironments)),
	}

	err := db.Transaction(ctx, func(ctx context.Context) error {
		project := models.Project{
			UserID:      user.ID,
			Name:        strings.TrimSpace(name),
			Slug:        strings.ToLower(strings.TrimSpace(slug)),
			Description: description,
		}
		if err := model.Create(ctx, &project); err != nil {
			return fmt.Errorf("create project: %w", err)
		}

		envs := make([]models.Environment, 0, len(defaultEnvironments))
		for _, spec := range defaultEnvironments {
			key, err := GenerateAPIKey(spec.Key)
			if err != nil {
				return err
			}

			env := models.Environment{
				ProjectID:    project.ID,
				Name:         spec.Name,
				Key:          spec.Key,
				APIKeyPrefix: key.Prefix,
				APIKeyHash:   key.Hash,
			}
			if err := model.Create(ctx, &env); err != nil {
				return fmt.Errorf("create environment %s: %w", spec.Key, err)
			}

			for _, quotaSpec := range defaultPlanQuotas {
				quota := models.PlanQuota{
					EnvironmentID:     env.ID,
					PlanKey:           quotaSpec.PlanKey,
					RequestsPerMinute: quotaSpec.RPM,
					MonthlyQuota:      quotaSpec.Monthly,
				}
				if err := model.Create(ctx, &quota); err != nil {
					return fmt.Errorf("create default quota %s: %w", quotaSpec.PlanKey, err)
				}
			}

			envs = append(envs, env)
			result.RawAPIKeys[spec.Key] = key.Raw
		}

		if err := RecordAuditLog(
			ctx,
			project.ID,
			nil,
			&user.ID,
			"project.created",
			"project",
			project.ID,
			fmt.Sprintf("Created project %s with prod, staging and dev environments", project.Name),
			nil,
			map[string]any{"name": project.Name, "slug": project.Slug},
		); err != nil {
			return err
		}

		result.Project = project
		result.Environments = envs
		return nil
	})
	if err != nil {
		return CreatedProjectResult{}, err
	}

	for _, env := range result.Environments {
		if _, err := PublishEnvironmentSnapshot(ctx, env.ID); err != nil {
			return CreatedProjectResult{}, err
		}
	}

	return result, nil
}

func RotateEnvironmentAPIKey(ctx context.Context, env *models.Environment, user *models.User) (string, error) {
	oldHash := env.APIKeyHash
	oldPrefix := env.APIKeyPrefix

	generated, err := GenerateAPIKey(env.Key)
	if err != nil {
		return "", err
	}

	if err := db.Transaction(ctx, func(ctx context.Context) error {
		if err := model.Update(ctx, env, db.Values{
			"api_key_prefix": generated.Prefix,
			"api_key_hash":   generated.Hash,
		}); err != nil {
			return fmt.Errorf("update environment api key: %w", err)
		}

		envID := env.ID
		return RecordAuditLog(
			ctx,
			env.ProjectID,
			&envID,
			&user.ID,
			"key.rotated",
			"environment",
			env.ID,
			fmt.Sprintf("Rotated API key for %s (%s -> %s)", env.Key, oldPrefix, generated.Prefix),
			map[string]any{"api_key_prefix": oldPrefix},
			map[string]any{"api_key_prefix": generated.Prefix},
		)
	}); err != nil {
		return "", err
	}

	if err := services.From(ctx).Snapshots.Invalidate(ctx, oldHash); err != nil {
		return "", err
	}

	if _, err := PublishEnvironmentSnapshot(ctx, env.ID); err != nil {
		return "", err
	}

	return generated.Raw, nil
}
