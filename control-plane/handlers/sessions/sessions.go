package sessions

import (
	"errors"
	"strings"

	"go.laravel.com/auth"
	"go.laravel.com/inertia"
	"go.laravel.com/rate"
	"go.laravel.com/validation"
	"go.laravel.com/validation/rule"
	"go.laravel.com/web"

	"app/actions"
	"app/handlers/mfa"
	"app/models"
)

type Login struct {
	Email    string `json:"email" transform:"lowercase"`
	Password string `json:"password"`
	Remember bool   `json:"remember"`
}

func (f *Login) Rules() validation.Rules {
	return validation.For(f,
		rule.Field(&f.Email, rule.Required, rule.Email, rule.Max(255)),
		rule.Field(&f.Password, rule.Required, rule.Max(255)),
	)
}

func Create(r *web.Request) *web.Response {
	return inertia.Render("Auth/Login")
}

func Store(r *web.Request) *web.Response {
	form, err := r.Validate[Login]()
	if err != nil {
		return web.Fail(err)
	}

	accountLimit := rate.PerMinute(5)
	ipLimit := rate.PerMinute(20)
	globalLimit := rate.PerMinute(100)

	accountKey := "login:acct:" + strings.ToLower(form.Email) + "|" + r.IP()
	ipKey := "login:ip:" + r.IP()
	globalKey := "login:global"

	for _, check := range []struct {
		key   string
		limit rate.Limit
	}{
		{key: accountKey, limit: accountLimit},
		{key: ipKey, limit: ipLimit},
		{key: globalKey, limit: globalLimit},
	} {
		if _, err := rate.Check(r, check.key, check.limit); err != nil {
			if tooMany, ok := errors.AsType[*rate.TooManyAttemptsError](err); ok {
				return web.Fail(tooMany.On(
					"email",
					"Too many login attempts. Please try again in :seconds seconds.",
				))
			}
			return web.Fail(err)
		}
	}

	user, err := auth.Validate[models.User](r, form.Email, form.Password)
	if err != nil {
		return web.Fail(err)
	}
	if user == nil {
		_ = rate.Hit(r, accountKey, accountLimit)
		_ = rate.Hit(r, ipKey, ipLimit)
		_ = rate.Hit(r, globalKey, globalLimit)
		return web.Invalid("email", "These credentials do not match our records.")
	}

	_ = rate.Clear(r, accountKey)

	if actions.IsMFAEnabled(r, user.ID) {
		r.Session().Put(mfa.SessionPendingUserID, user.ID)
		r.Session().Put(mfa.SessionPendingRemember, form.Remember)
		return web.RedirectRoute("mfa.challenge")
	}

	if err := auth.Login(r, user, form.Remember); err != nil {
		return web.Fail(err)
	}

	return auth.RedirectIntendedRoute("dashboard")
}

func Destroy(r *web.Request) *web.Response {
	if err := auth.Logout(r); err != nil {
		return web.Fail(err)
	}

	inertia.ClearHistory(r)

	return web.RedirectRoute("login")
}
