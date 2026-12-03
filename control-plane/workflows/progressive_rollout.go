package workflows

import (
	"context"
	"fmt"
	"time"

	"go.laravel.com/date"
	"go.laravel.com/db"
	"go.laravel.com/model"
	"go.laravel.com/workflow"

	"app/actions"
	"app/models"
)

type RolloutHealth struct {
	Hits      int64   `json:"hits"`
	Errors    int64   `json:"errors"`
	ErrorRate float64 `json:"error_rate"`
	Healthy   bool    `json:"healthy"`
}

type ProgressiveRollout struct {
	ScheduleID          int64 `json:"schedule_id"`
	FlagID              int64 `json:"flag_id"`
	EnvironmentID       int64 `json:"environment_id"`
	ProjectID           int64 `json:"project_id"`
	UserID              int64 `json:"user_id"`
	Steps               []int `json:"steps"`
	IntervalSeconds     int   `json:"interval_seconds"`
	MaxErrorRatePercent int   `json:"max_error_rate_percent"`
}

func (ProgressiveRollout) WorkflowName() string {
	return "flagforge.progressive_rollout"
}

func (w ProgressiveRollout) Handle(run *workflow.Run) (string, error) {
	interval := time.Duration(max(w.IntervalSeconds, 1)) * time.Second

	for idx, pct := range w.Steps {
		run.SetAttribute("phase", fmt.Sprintf("step-%d-%dpct", idx+1, pct))

		if idx > 0 {
			health, err := run.Step(fmt.Sprintf("check-health-%d", idx), w.checkHealth)
			if err != nil {
				return "", err
			}
			if !health.Healthy {
				if err := run.Do(fmt.Sprintf("abort-rollout-%d", idx), w.abortRollout(health)); err != nil {
					return "", err
				}
				return "aborted", nil
			}
		}

		if err := run.Do(fmt.Sprintf("apply-step-%d", idx), w.applyStep(idx, pct)); err != nil {
			return "", err
		}

		if idx < len(w.Steps)-1 {
			if err := run.Sleep(interval, workflow.Named(fmt.Sprintf("wait-after-step-%d", idx+1))); err != nil {
				return "", err
			}
		}
	}

	if err := run.Do("mark-completed", w.markCompleted); err != nil {
		return "", err
	}

	return "completed", nil
}

func (w ProgressiveRollout) checkHealth(ctx context.Context) (RolloutHealth, error) {
	flag, err := model.Find[models.FeatureFlag](ctx, w.FlagID)
	if err != nil {
		return RolloutHealth{}, err
	}

	since := date.Now(ctx).Add(-1 * time.Hour)
	metrics, err := model.Query[models.EvaluationMetric]().
		WhereEq("environment_id", w.EnvironmentID).
		WhereEq("flag_key", flag.Key).
		WhereGe("bucket_hour", since).
		Get(ctx)
	if err != nil {
		return RolloutHealth{}, err
	}

	var hits, errs int64
	for _, m := range metrics {
		hits += m.HitCount
		errs += m.ErrorCount
	}

	if hits == 0 {
		return RolloutHealth{Hits: 0, Errors: errs, ErrorRate: 0, Healthy: true}, nil
	}

	rate := (float64(errs) / float64(hits)) * 100.0
	return RolloutHealth{
		Hits:      hits,
		Errors:    errs,
		ErrorRate: rate,
		Healthy:   rate <= float64(w.MaxErrorRatePercent),
	}, nil
}

func (w ProgressiveRollout) applyStep(stepIndex int, percent int) func(context.Context) error {
	return func(ctx context.Context) error {
		flag, err := model.Find[models.FeatureFlag](ctx, w.FlagID)
		if err != nil {
			return err
		}

		schedule, err := model.Find[models.RolloutSchedule](ctx, w.ScheduleID)
		if err != nil {
			return err
		}

		before := flag.SnapshotState()

		if err := db.Transaction(ctx, func(ctx context.Context) error {
			if err := model.Update(ctx, &flag, db.Values{
				"enabled":         true,
				"rollout_percent": percent,
			}); err != nil {
				return err
			}

			if err := model.Update(ctx, &schedule, db.Values{
				"current_step_index": stepIndex,
			}); err != nil {
				return err
			}

			envID := w.EnvironmentID
			uid := w.UserID
			return actions.RecordAuditLog(
				ctx,
				w.ProjectID,
				&envID,
				&uid,
				"rollout.step",
				"feature_flag",
				flag.ID,
				fmt.Sprintf("Progressive rollout advanced %s to %d%% (step %d/%d)", flag.Key, percent, stepIndex+1, len(w.Steps)),
				before,
				flag.SnapshotState(),
			)
		}); err != nil {
			return err
		}

		_, err = actions.PublishEnvironmentSnapshot(ctx, w.EnvironmentID)
		return err
	}
}

func (w ProgressiveRollout) abortRollout(health RolloutHealth) func(context.Context) error {
	return func(ctx context.Context) error {
		flag, err := model.Find[models.FeatureFlag](ctx, w.FlagID)
		if err != nil {
			return err
		}

		schedule, err := model.Find[models.RolloutSchedule](ctx, w.ScheduleID)
		if err != nil {
			return err
		}

		before := flag.SnapshotState()
		now := date.Now(ctx)

		if err := db.Transaction(ctx, func(ctx context.Context) error {
			if err := model.Update(ctx, &flag, db.Values{
				"rollout_percent": 0,
			}); err != nil {
				return err
			}

			if err := model.Update(ctx, &schedule, db.Values{
				"status":       models.RolloutStatusAborted,
				"completed_at": &now,
			}); err != nil {
				return err
			}

			envID := w.EnvironmentID
			uid := w.UserID
			return actions.RecordAuditLog(
				ctx,
				w.ProjectID,
				&envID,
				&uid,
				"rollout.aborted",
				"feature_flag",
				flag.ID,
				fmt.Sprintf("Auto-aborted rollout for %s (error rate %.1f%% exceeded %d%%)", flag.Key, health.ErrorRate, w.MaxErrorRatePercent),
				before,
				flag.SnapshotState(),
			)
		}); err != nil {
			return err
		}

		_, err = actions.PublishEnvironmentSnapshot(ctx, w.EnvironmentID)
		return err
	}
}

func (w ProgressiveRollout) markCompleted(ctx context.Context) error {
	schedule, err := model.Find[models.RolloutSchedule](ctx, w.ScheduleID)
	if err != nil {
		return err
	}

	now := date.Now(ctx)
	return model.Update(ctx, &schedule, db.Values{
		"status":       models.RolloutStatusCompleted,
		"completed_at": &now,
	})
}
