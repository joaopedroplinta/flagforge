package bootstrap

import (
	"os"
	"strings"

	laravel "go.laravel.com"
	"go.laravel.com/auth"
	"go.laravel.com/config"
	"go.laravel.com/db"
	"go.laravel.com/db/postgres"
	"go.laravel.com/inertia"
	"go.laravel.com/web"

	"app/commands"
	"app/database/migrations"
	"app/database/schema"
	"app/database/seeders"
	"app/jobs"
	"app/listeners"
	"app/models"
	"app/resources"
	"app/routes"
	"app/services"
	"app/workflows"
)

func Options() laravel.Options {
	return laravel.Options{
		Routes: laravel.Routes{
			Web:      routes.Web,
			API:      routes.API,
			Channels: routes.Channels,
			Health:   "/up",
		},
		Middleware: func(m *laravel.Middleware, cfg *config.Config) {
			// Explicit trusted-proxy boundary: empty by default so spoofed
			// X-Forwarded-* headers are stripped unless exact proxy CIDRs are configured.
			m.Proxies = parseTrustedProxies(os.Getenv("TRUSTED_PROXIES"))
			m.Global.Append(web.MiddlewareFunc(securityHeaders))

			m.Web.Append(auth.Session[models.User]{})

			m.Web.Append(inertia.Middleware{
				Share:          share,
				ErrorPage:      "Error",
				EncryptHistory: true,
			})
		},
		Views: resources.Views,

		Drivers:    []db.Driver{postgres.Driver},
		Migrations: migrations.All,
		Schema:     schema.Dumps,
		Seeders:    seeders.All,

		Commands:  commands.All,
		Schedule:  commands.Schedule,
		Listeners: listeners.All,
		Jobs:      jobs.All,
		Workflows: workflows.All,

		Services: laravel.BuildServices(services.New),
	}
}

func parseTrustedProxies(raw string) []string {
	if strings.TrimSpace(raw) == "" {
		return nil
	}
	parts := strings.Split(raw, ",")
	out := make([]string, 0, len(parts))
	for _, p := range parts {
		trimmed := strings.TrimSpace(p)
		if trimmed != "" && trimmed != "*" {
			out = append(out, trimmed)
		}
	}
	return out
}

func securityHeaders(r *web.Request, next web.Next) *web.Response {
	res := next(r).
		WithHeader("X-Frame-Options", "DENY").
		WithHeader("X-Content-Type-Options", "nosniff").
		WithHeader("Referrer-Policy", "strict-origin-when-cross-origin").
		WithHeader("Permissions-Policy", "camera=(), microphone=(), geolocation=()")

	if r.IsSecure() {
		res = res.WithHeader("Strict-Transport-Security", "max-age=31536000; includeSubDomains")
	}

	return res
}

func share(r *web.Request) (inertia.Props, error) {
	return inertia.Props{
		"name":   config.From(r).App.Name,
		"status": r.Session().Get("status"),
		"auth": map[string]any{
			"user": models.CurrentUser(r),
		},
	}, nil
}
