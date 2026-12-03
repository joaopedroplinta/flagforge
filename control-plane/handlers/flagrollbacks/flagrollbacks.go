package flagrollbacks

import (
	"fmt"
	"net/http"

	"go.laravel.com/db"
	"go.laravel.com/inertia"
	"go.laravel.com/model"
	"go.laravel.com/web"

	"app/actions"
	"app/models"
)

func Store(r *web.Request) *web.Response {
	auditID, err := r.PathInt("audit")
	if err != nil {
		return web.Fail(err)
	}

	user := models.CurrentUser(r)
	audit, err := model.Find[models.AuditLog](r, auditID)
	if db.IsNotFound(err) {
		return web.Abort(http.StatusNotFound)
	}
	if err != nil {
		return web.Fail(err)
	}

	if audit.TargetType != "feature_flag" {
		return web.Invalid("audit", "Only feature flag audit entries can be rolled back.")
	}

	flag, env, project, err := actions.FindOwnedFlag(r, user, audit.TargetID)
	if err != nil {
		return web.Fail(err)
	}
	if audit.ProjectID != project.ID {
		return web.Abort(http.StatusNotFound)
	}

	if err := actions.RollbackFlagFromAudit(r, &env, &flag, &audit, user); err != nil {
		return web.Fail(err)
	}

	inertia.Flash(r, "toast", fmt.Sprintf("Rolled back %s to audit #%d and synced to Redis.", flag.Key, audit.ID))

	return web.Redirect(fmt.Sprintf("/dashboard?project=%d&env=%d", project.ID, env.ID))
}
