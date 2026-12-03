package flagtoggles

import (
	"fmt"

	"go.laravel.com/inertia"
	"go.laravel.com/web"

	"app/actions"
	"app/models"
)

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

	if err := actions.ToggleFlag(r, &env, &flag, user); err != nil {
		return web.Fail(err)
	}

	state := "disabled"
	if flag.Enabled {
		state = "enabled"
	}
	inertia.Flash(r, "toast", fmt.Sprintf("Flag %s is now %s in %s.", flag.Key, state, env.Key))

	return web.Redirect(fmt.Sprintf("/dashboard?project=%d&env=%d", project.ID, env.ID))
}
