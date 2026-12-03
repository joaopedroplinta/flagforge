package projects

import (
	"fmt"

	"go.laravel.com/inertia"
	"go.laravel.com/model"
	"go.laravel.com/validation"
	"go.laravel.com/validation/rule"
	"go.laravel.com/web"

	"app/actions"
	"app/models"
	"app/services"
)

type StoreProject struct {
	Name        string  `json:"name"`
	Slug        string  `json:"slug" transform:"lowercase"`
	Description *string `json:"description"`
}

func (f *StoreProject) Rules() validation.Rules {
	return validation.For(f,
		rule.Field(&f.Name, rule.Required, rule.Min(2), rule.Max(120)),
		rule.Field(&f.Slug, rule.Required, rule.Min(2), rule.Max(80), rule.AlphaDash, rule.ASCII, model.Unique[models.Project]()),
		rule.Field(&f.Description, rule.Max(500)),
	)
}

func Store(r *web.Request) *web.Response {
	form, err := r.Validate[StoreProject]()
	if err != nil {
		return web.Fail(err)
	}

	user := models.CurrentUser(r)
	created, err := actions.CreateProjectWithDefaults(r, user, form.Name, form.Slug, form.Description)
	if err != nil {
		return web.Fail(err)
	}

	if rawKey, ok := created.RawAPIKeys["prod"]; ok {
		inertia.Flash(r, "revealedApiKey", map[string]string{
			"environment": "prod",
			"key":         rawKey,
		})
	}
	inertia.Flash(r, "toast", fmt.Sprintf("Project %s created with prod, staging, and dev keys.", created.Project.Name))

	return web.Redirect(fmt.Sprintf("/dashboard?project=%d", created.Project.ID))
}

func Destroy(r *web.Request) *web.Response {
	projectID, err := r.PathInt("project")
	if err != nil {
		return web.Fail(err)
	}

	user := models.CurrentUser(r)
	project, err := actions.FindOwnedProject(r, user, projectID)
	if err != nil {
		return web.Fail(err)
	}

	envs, err := model.Query[models.Environment]().
		WhereEq("project_id", project.ID).
		Get(r)
	if err != nil {
		return web.Fail(err)
	}

	if err := model.Delete(r, &project); err != nil {
		return web.Fail(err)
	}

	for _, env := range envs {
		_ = services.From(r).Snapshots.Invalidate(r, env.APIKeyHash)
	}

	inertia.Flash(r, "toast", fmt.Sprintf("Project %s deleted.", project.Name))

	return web.RedirectRoute("dashboard")
}
