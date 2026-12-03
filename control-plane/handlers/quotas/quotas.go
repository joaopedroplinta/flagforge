package quotas

import (
	"fmt"

	"go.laravel.com/inertia"
	"go.laravel.com/validation"
	"go.laravel.com/validation/rule"
	"go.laravel.com/web"

	"app/actions"
	"app/models"
)

type UpdateQuota struct {
	PlanKey           string `json:"plan_key" transform:"lowercase"`
	RequestsPerMinute int    `json:"requests_per_minute"`
	MonthlyQuota      int64  `json:"monthly_quota"`
}

func (f *UpdateQuota) Rules() validation.Rules {
	return validation.For(f,
		rule.Field(&f.PlanKey, rule.Required, rule.Min(2), rule.Max(40), rule.AlphaDash, rule.ASCII),
		rule.Field(&f.RequestsPerMinute, rule.Required, rule.Between(1, 1000000)),
		rule.Field(&f.MonthlyQuota, rule.Required, rule.Between(1, 1000000000)),
	)
}

func Update(r *web.Request) *web.Response {
	envID, err := r.PathInt("environment")
	if err != nil {
		return web.Fail(err)
	}

	user := models.CurrentUser(r)
	env, project, err := actions.FindOwnedEnvironment(r, user, envID)
	if err != nil {
		return web.Fail(err)
	}

	form, err := r.Validate[UpdateQuota]()
	if err != nil {
		return web.Fail(err)
	}

	quota, err := actions.UpsertPlanQuota(r, &env, user, form.PlanKey, form.RequestsPerMinute, form.MonthlyQuota)
	if err != nil {
		return web.Fail(err)
	}

	inertia.Flash(r, "toast", fmt.Sprintf("Updated %s quota (%d req/min, %d/mo).", quota.PlanKey, quota.RequestsPerMinute, quota.MonthlyQuota))

	return web.Redirect(fmt.Sprintf("/dashboard?project=%d&env=%d", project.ID, env.ID))
}
