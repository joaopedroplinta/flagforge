package rollouts

import (
	"fmt"
	"net/http"

	"go.laravel.com/date"
	"go.laravel.com/db"
	"go.laravel.com/inertia"
	"go.laravel.com/model"
	"go.laravel.com/validation"
	"go.laravel.com/validation/rule"
	"go.laravel.com/web"
	"go.laravel.com/workflow"

	"app/actions"
	"app/models"
	"app/workflows"
)

type StartRollout struct {
	Steps               []int `json:"steps"`
	IntervalSeconds     int   `json:"interval_seconds"`
	MaxErrorRatePercent int   `json:"max_error_rate_percent"`
}

func (f *StartRollout) Rules() validation.Rules {
	return validation.For(f,
		rule.Field(&f.Steps, rule.Required, rule.Min(2), rule.Max(10)),
		rule.Field(&f.IntervalSeconds, rule.Required, rule.Between(5, 86400)),
		rule.Field(&f.MaxErrorRatePercent, rule.Required, rule.Between(1, 50)),
	)
}

func Store(r *web.Request) *web.Response {
	flagID, err := r.PathInt("flag")
	if err != nil {
		return web.Fail(err)
	}

	user := models.CurrentUser(r)
	flag, env, project, err := actions.FindOwnedFlag(r, user, flagID)
	if err != nil {
		return web.Fail(err)
	}

	form, err := r.Validate[StartRollout]()
	if err != nil {
		return web.Fail(err)
	}

	for i, step := range form.Steps {
		if step < 0 || step > 100 {
			return web.Invalid(fmt.Sprintf("steps.%d", i), "Each step percentage must be between 0 and 100.")
		}
		if i > 0 && step <= form.Steps[i-1] {
			return web.Invalid("steps", "Rollout steps must be strictly increasing.")
		}
	}

	schedule := models.RolloutSchedule{
		FeatureFlagID:       flag.ID,
		UserID:              user.ID,
		Status:              models.RolloutStatusRunning,
		StepsJSON:           db.JSON[[]int]{V: form.Steps},
		IntervalSeconds:     form.IntervalSeconds,
		CurrentStepIndex:    0,
		MaxErrorRatePercent: form.MaxErrorRatePercent,
		StartedAt:           date.Now(r),
	}
	if err := model.Create(r, &schedule); err != nil {
		return web.Fail(err)
	}

	uniqueKey := fmt.Sprintf("flagforge.rollout.%d", flag.ID)
	started, err := workflow.Attribute("project", project.Slug).
		Attribute("flag", flag.Key).
		StartOnce(r, uniqueKey, workflows.ProgressiveRollout{
			ScheduleID:          schedule.ID,
			FlagID:              flag.ID,
			EnvironmentID:       env.ID,
			ProjectID:           project.ID,
			UserID:              user.ID,
			Steps:               form.Steps,
			IntervalSeconds:     form.IntervalSeconds,
			MaxErrorRatePercent: form.MaxErrorRatePercent,
		})
	if err != nil {
		_ = model.Delete(r, &schedule)
		return web.Fail(err)
	}

	if started.Outcome == workflow.StartedExisting {
		_ = model.Delete(r, &schedule)
		return web.Invalid("steps", "A progressive rollout is already running for this flag.")
	}

	runID := started.ID
	if err := model.Update(r, &schedule, db.Values{"workflow_run_id": &runID}); err != nil {
		return web.Fail(err)
	}

	envID := env.ID
	_ = actions.RecordAuditLog(
		r,
		project.ID,
		&envID,
		&user.ID,
		"rollout.started",
		"feature_flag",
		flag.ID,
		fmt.Sprintf("Started durable rollout for %s: %v every %ds", flag.Key, form.Steps, form.IntervalSeconds),
		nil,
		map[string]any{"steps": form.Steps, "interval_seconds": form.IntervalSeconds, "workflow_run_id": runID},
	)

	inertia.Flash(r, "toast", fmt.Sprintf("Durable rollout workflow started for %s.", flag.Key))

	return web.Redirect(fmt.Sprintf("/dashboard?project=%d&env=%d", project.ID, env.ID))
}

func Destroy(r *web.Request) *web.Response {
	scheduleID, err := r.PathInt("rollout")
	if err != nil {
		return web.Fail(err)
	}

	user := models.CurrentUser(r)
	schedule, err := model.Find[models.RolloutSchedule](r, scheduleID)
	if db.IsNotFound(err) {
		return web.Abort(http.StatusNotFound)
	}
	if err != nil {
		return web.Fail(err)
	}

	flag, env, project, err := actions.FindOwnedFlag(r, user, schedule.FeatureFlagID)
	if err != nil {
		return web.Fail(err)
	}

	if schedule.WorkflowRunID != nil {
		_, _ = workflow.Cancel(r, *schedule.WorkflowRunID, "Cancelled by operator from Control Plane")
	}

	now := date.Now(r)
	if err := model.Update(r, &schedule, db.Values{
		"status":       models.RolloutStatusCancelled,
		"completed_at": &now,
	}); err != nil {
		return web.Fail(err)
	}

	envID := env.ID
	_ = actions.RecordAuditLog(
		r,
		project.ID,
		&envID,
		&user.ID,
		"rollout.cancelled",
		"feature_flag",
		flag.ID,
		fmt.Sprintf("Cancelled rollout schedule #%d for %s", schedule.ID, flag.Key),
		nil,
		nil,
	)

	inertia.Flash(r, "toast", fmt.Sprintf("Cancelled progressive rollout for %s.", flag.Key))

	return web.Redirect(fmt.Sprintf("/dashboard?project=%d&env=%d", project.ID, env.ID))
}
