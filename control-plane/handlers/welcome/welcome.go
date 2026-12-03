package welcome

import (
	laravel "go.laravel.com"
	"go.laravel.com/auth"
	"go.laravel.com/inertia"
	"go.laravel.com/web"

	"app/services"
)

func Show(r *web.Request) *web.Response {
	if auth.Check(r) {
		return web.RedirectRoute("dashboard")
	}

	return inertia.Render("Welcome", inertia.Props{
		"laravelVersion": laravel.Version,
		"evalEngineUrl":  services.From(r).EvalEngineURL,
	})
}
