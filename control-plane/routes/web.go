package routes

import (
	"net/http"

	"go.laravel.com/auth"
	"go.laravel.com/config"
	"go.laravel.com/middleware"
	"go.laravel.com/routing"
	"go.laravel.com/web"

	"app/handlers/apikeys"
	"app/handlers/dashboard"
	"app/handlers/flagpromotions"
	"app/handlers/flagrollbacks"
	"app/handlers/flags"
	"app/handlers/flagtoggles"
	"app/handlers/mfa"
	"app/handlers/playground"
	"app/handlers/projects"
	"app/handlers/quotas"
	"app/handlers/registrations"
	"app/handlers/rollouts"
	"app/handlers/sessions"
	"app/handlers/webhooks"
	"app/handlers/welcome"
)

func Web(route *routing.Router, cfg *config.Config) {
	route.Get("/", welcome.Show).Name("home")

	route.Middleware(auth.RedirectIfAuthenticated{}).Group(func(route *routing.Router) {
		route.Get("/login", sessions.Create).Name("login")
		route.Post("/login", sessions.Store).Name("login.store")
		route.Get("/mfa-challenge", mfa.ShowChallenge).Name("mfa.challenge")
		route.Post("/mfa-challenge", mfa.VerifyChallenge).Name("mfa.challenge.verify")
		route.Get("/register", registrations.Create).Name("register")
		route.Post("/register", registrations.Store).
			Middleware(middleware.ThrottlePerMinute(10).WithBucket("register")).
			Name("register.store")
	})

	route.Middleware(auth.Authenticate{}).Group(func(route *routing.Router) {
		route.Post("/logout", sessions.Destroy).Name("logout")
		route.Get("/dashboard", dashboard.Show).Name("dashboard")

		route.Post("/projects", projects.Store).Name("projects.store")
		route.Delete("/projects/{project}", projects.Destroy).Name("projects.destroy")
		route.Post("/projects/{project}/webhooks", webhooks.Store).Name("webhooks.store")
		route.Post("/webhooks/{webhook}/toggle", webhooks.Toggle).Name("webhooks.toggle")
		route.Delete("/webhooks/{webhook}", webhooks.Destroy).Name("webhooks.destroy")

		route.Post("/mfa/setup", mfa.Setup).Name("mfa.setup")
		route.Post("/mfa/confirm", mfa.Confirm).Name("mfa.confirm")
		route.Delete("/mfa", mfa.Destroy).Name("mfa.destroy")

		route.Post("/environments/{environment}/api-keys", apikeys.Store).Name("environments.api-keys.store")
		route.Post("/environments/{environment}/flags", flags.Store).Name("flags.store")
		route.Put("/environments/{environment}/quotas", quotas.Update).Name("quotas.update")

		route.Put("/flags/{flag}", flags.Update).Name("flags.update")
		route.Delete("/flags/{flag}", flags.Destroy).Name("flags.destroy")
		route.Post("/flags/{flag}/toggle", flagtoggles.Store).Name("flags.toggle")
		route.Post("/flags/{flag}/promote", flagpromotions.Store).Name("flags.promote")
		route.Post("/flags/{flag}/rollouts", rollouts.Store).Name("rollouts.store")

		route.Delete("/rollouts/{rollout}", rollouts.Destroy).Name("rollouts.destroy")
		route.Post("/audit-logs/{audit}/rollback", flagrollbacks.Store).Name("audit.rollback")

		route.Post("/playground/evaluate", playground.Store).
			Middleware(middleware.ThrottlePerMinute(120).WithBucket("playground")).
			Name("playground.evaluate")
	})

	route.Fallback(func(*web.Request) *web.Response {
		return web.Abort(http.StatusNotFound)
	})
}
