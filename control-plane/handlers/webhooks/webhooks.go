package webhooks

import (
	"fmt"
	"net/http"
	"strconv"

	"go.laravel.com/db"
	"go.laravel.com/inertia"
	"go.laravel.com/model"
	"go.laravel.com/validation"
	"go.laravel.com/validation/rule"
	"go.laravel.com/web"

	"app/actions"
	"app/models"
)

type CreateWebhookRequest struct {
	Name   string   `json:"name"`
	URL    string   `json:"url"`
	Events []string `json:"events"`
}

func (f *CreateWebhookRequest) Rules() validation.Rules {
	return validation.For(f,
		rule.Field(&f.Name, rule.Required, rule.Min(2), rule.Max(120)),
		rule.Field(&f.URL, rule.Required, rule.Max(500)),
	)
}

func Store(r *web.Request) *web.Response {
	user := models.CurrentUser(r)
	if user == nil {
		return web.Abort(http.StatusUnauthorized)
	}

	projectID, err := strconv.ParseInt(r.PathValue("project"), 10, 64)
	if err != nil {
		return web.Abort(http.StatusNotFound)
	}

	project, err := actions.FindOwnedProject(r, user, projectID)
	if err != nil {
		return web.Fail(err)
	}

	form, err := r.Validate[CreateWebhookRequest]()
	if err != nil {
		return web.Fail(err)
	}

	created, err := actions.CreateProjectWebhook(r, &project, form.Name, form.URL, form.Events)
	if err != nil {
		return web.Invalid("url", err.Error())
	}

	inertia.Flash(r, "revealedWebhookSecret", map[string]string{
		"name":   created.Webhook.Name,
		"secret": created.RawSecret,
	})
	inertia.Flash(r, "toast", "Webhook created. Copy the HMAC signing secret now — it is shown once only.")

	return web.Redirect(fmt.Sprintf("/dashboard?project=%d", project.ID))
}

func Toggle(r *web.Request) *web.Response {
	user := models.CurrentUser(r)
	if user == nil {
		return web.Abort(http.StatusUnauthorized)
	}

	whID, err := strconv.ParseInt(r.PathValue("webhook"), 10, 64)
	if err != nil {
		return web.Abort(http.StatusNotFound)
	}

	wh, project, err := actions.FindOwnedWebhook(r, user, whID)
	if err != nil {
		return web.Fail(err)
	}

	if err := model.Update(r, &wh, db.Values{"enabled": !wh.Enabled}); err != nil {
		return web.Fail(err)
	}

	return web.Redirect(fmt.Sprintf("/dashboard?project=%d", project.ID))
}

func Destroy(r *web.Request) *web.Response {
	user := models.CurrentUser(r)
	if user == nil {
		return web.Abort(http.StatusUnauthorized)
	}

	whID, err := strconv.ParseInt(r.PathValue("webhook"), 10, 64)
	if err != nil {
		return web.Abort(http.StatusNotFound)
	}

	wh, project, err := actions.FindOwnedWebhook(r, user, whID)
	if err != nil {
		return web.Fail(err)
	}

	if err := model.Delete(r, &wh); err != nil {
		return web.Fail(err)
	}

	inertia.Flash(r, "toast", "Webhook removed.")
	return web.Redirect(fmt.Sprintf("/dashboard?project=%d", project.ID))
}
