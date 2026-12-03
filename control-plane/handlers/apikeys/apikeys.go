package apikeys

import (
	"fmt"

	"go.laravel.com/inertia"
	"go.laravel.com/web"

	"app/actions"
	"app/models"
)

func Store(r *web.Request) *web.Response {
	envID, err := r.PathInt("environment")
	if err != nil {
		return web.Fail(err)
	}

	user := models.CurrentUser(r)
	env, project, err := actions.FindOwnedEnvironment(r, user, envID)
	if err != nil {
		return web.Fail(err)
	}

	rawKey, err := actions.RotateEnvironmentAPIKey(r, &env, user)
	if err != nil {
		return web.Fail(err)
	}

	inertia.Flash(r, "revealedApiKey", map[string]string{
		"environment": env.Key,
		"key":         rawKey,
	})
	inertia.Flash(r, "toast", fmt.Sprintf("Rotated %s API key. Previous key was invalidated in Redis immediately.", env.Key))

	return web.Redirect(fmt.Sprintf("/dashboard?project=%d&env=%d", project.ID, env.ID))
}
