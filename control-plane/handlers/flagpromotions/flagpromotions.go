package flagpromotions

import (
	"fmt"
	"net/http"
	"strconv"

	"go.laravel.com/inertia"
	"go.laravel.com/validation"
	"go.laravel.com/validation/rule"
	"go.laravel.com/web"

	"app/actions"
	"app/models"
)

type PromoteRequest struct {
	TargetEnvironmentID int64 `json:"target_environment_id"`
}

func (f *PromoteRequest) Rules() validation.Rules {
	return validation.For(f,
		rule.Field(&f.TargetEnvironmentID, rule.Required, rule.Min(1)),
	)
}

func Store(r *web.Request) *web.Response {
	user := models.CurrentUser(r)
	if user == nil {
		return web.Abort(http.StatusUnauthorized)
	}

	flagID, err := strconv.ParseInt(r.PathValue("flag"), 10, 64)
	if err != nil {
		return web.Abort(http.StatusNotFound)
	}

	form, err := r.Validate[PromoteRequest]()
	if err != nil {
		return web.Fail(err)
	}

	flag, sourceEnv, project, err := actions.FindOwnedFlag(r, user, flagID)
	if err != nil {
		return web.Fail(err)
	}

	targetEnv, targetProject, err := actions.FindOwnedEnvironment(r, user, form.TargetEnvironmentID)
	if err != nil {
		return web.Fail(err)
	}

	if targetProject.ID != project.ID || targetEnv.ID == sourceEnv.ID {
		return web.Invalid("target_environment_id", "Choose a different environment within the same project.")
	}

	if _, err := actions.PromoteFlag(r, &sourceEnv, &targetEnv, &flag, user); err != nil {
		return web.Fail(err)
	}

	inertia.Flash(r, "toast", fmt.Sprintf("Flag %s promoted from %s to %s and synced to Redis.", flag.Key, sourceEnv.Name, targetEnv.Name))

	return web.Redirect(fmt.Sprintf("/dashboard?project=%d&env=%d", project.ID, targetEnv.ID))
}
