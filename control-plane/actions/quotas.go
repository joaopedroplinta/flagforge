package actions

import (
	"context"
	"fmt"

	"go.laravel.com/db"
	"go.laravel.com/model"

	"app/models"
)

func UpsertPlanQuota(
	ctx context.Context,
	env *models.Environment,
	user *models.User,
	planKey string,
	rpm int,
	monthly int64,
) (models.PlanQuota, error) {
	var quota models.PlanQuota

	if err := db.Transaction(ctx, func(ctx context.Context) error {
		existing, err := model.Query[models.PlanQuota]().
			WhereEq("environment_id", env.ID).
			WhereEq("plan_key", planKey).
			First(ctx)

		var before any
		if db.IsNotFound(err) {
			quota = models.PlanQuota{
				EnvironmentID:     env.ID,
				PlanKey:           planKey,
				RequestsPerMinute: rpm,
				MonthlyQuota:      monthly,
			}
			if err := model.Create(ctx, &quota); err != nil {
				return fmt.Errorf("create plan quota: %w", err)
			}
		} else if err != nil {
			return fmt.Errorf("find plan quota: %w", err)
		} else {
			before = map[string]any{
				"plan_key":            existing.PlanKey,
				"requests_per_minute": existing.RequestsPerMinute,
				"monthly_quota":       existing.MonthlyQuota,
			}
			quota = existing
			if err := model.Update(ctx, &quota, db.Values{
				"requests_per_minute": rpm,
				"monthly_quota":       monthly,
			}); err != nil {
				return fmt.Errorf("update plan quota: %w", err)
			}
		}

		envID := env.ID
		return RecordAuditLog(
			ctx,
			env.ProjectID,
			&envID,
			&user.ID,
			"quota.updated",
			"plan_quota",
			quota.ID,
			fmt.Sprintf("Updated %s quota in %s to %d req/min and %d/mo", planKey, env.Key, rpm, monthly),
			before,
			map[string]any{
				"plan_key":            quota.PlanKey,
				"requests_per_minute": quota.RequestsPerMinute,
				"monthly_quota":       quota.MonthlyQuota,
			},
		)
	}); err != nil {
		return models.PlanQuota{}, err
	}

	if _, err := PublishEnvironmentSnapshot(ctx, env.ID); err != nil {
		return models.PlanQuota{}, err
	}

	return quota, nil
}
