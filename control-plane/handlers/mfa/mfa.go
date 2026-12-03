package mfa

import (
	"errors"
	"fmt"
	"net/http"

	"go.laravel.com/auth"
	"go.laravel.com/hash"
	"go.laravel.com/inertia"
	"go.laravel.com/model"
	"go.laravel.com/rate"
	"go.laravel.com/validation"
	"go.laravel.com/validation/rule"
	"go.laravel.com/web"

	"app/actions"
	"app/models"
)

const (
	SessionPendingUserID   = "mfa_pending_user_id"
	SessionPendingRemember = "mfa_pending_remember"
)

type ConfirmRequest struct {
	Code string `json:"code"`
}

func (f *ConfirmRequest) Rules() validation.Rules {
	return validation.For(f,
		rule.Field(&f.Code, rule.Required, rule.Min(6), rule.Max(16)),
	)
}

type DisableRequest struct {
	Password string `json:"password"`
}

func (f *DisableRequest) Rules() validation.Rules {
	return validation.For(f,
		rule.Field(&f.Password, rule.Required, rule.Max(255)),
	)
}

func Setup(r *web.Request) *web.Response {
	user := models.CurrentUser(r)
	if user == nil {
		return web.Abort(http.StatusUnauthorized)
	}

	res, err := actions.BeginMFASetup(r, user)
	if err != nil {
		return web.Fail(err)
	}

	inertia.Flash(r, "mfaSetup", map[string]string{
		"secret":      res.Secret,
		"otpauth_uri": res.OtpAuthURI,
	})
	return web.RedirectRoute("dashboard")
}

func Confirm(r *web.Request) *web.Response {
	user := models.CurrentUser(r)
	if user == nil {
		return web.Abort(http.StatusUnauthorized)
	}

	form, err := r.Validate[ConfirmRequest]()
	if err != nil {
		return web.Fail(err)
	}

	recoveryCodes, err := actions.ConfirmMFASetup(r, user, form.Code)
	if err != nil {
		return web.Invalid("code", err.Error())
	}

	inertia.Flash(r, "mfaRecoveryCodes", recoveryCodes)
	inertia.Flash(r, "toast", "Two-factor authentication enabled. Save your recovery codes now — they are shown once only.")
	return web.RedirectRoute("dashboard")
}

func Destroy(r *web.Request) *web.Response {
	user := models.CurrentUser(r)
	if user == nil {
		return web.Abort(http.StatusUnauthorized)
	}

	form, err := r.Validate[DisableRequest]()
	if err != nil {
		return web.Fail(err)
	}

	if !hash.Check(form.Password, user.Password) {
		return web.Invalid("password", "Current password is incorrect.")
	}

	if err := actions.DisableMFA(r, user); err != nil {
		return web.Fail(err)
	}

	inertia.Flash(r, "toast", "Two-factor authentication disabled.")
	return web.RedirectRoute("dashboard")
}

func ShowChallenge(r *web.Request) *web.Response {
	if pendingUserID(r) == 0 {
		return web.RedirectRoute("login")
	}
	return inertia.Render("Auth/MfaChallenge")
}

func VerifyChallenge(r *web.Request) *web.Response {
	userID := pendingUserID(r)
	if userID == 0 {
		return web.RedirectRoute("login")
	}

	form, err := r.Validate[ConfirmRequest]()
	if err != nil {
		return web.Fail(err)
	}

	userLimit := rate.PerMinute(5)
	ipLimit := rate.PerMinute(20)
	userKey := fmt.Sprintf("mfa:user:%d|%s", userID, r.IP())
	ipKey := "mfa:ip:" + r.IP()

	for _, check := range []struct {
		key   string
		limit rate.Limit
	}{
		{key: userKey, limit: userLimit},
		{key: ipKey, limit: ipLimit},
	} {
		if _, err := rate.Check(r, check.key, check.limit); err != nil {
			if tooMany, ok := errors.AsType[*rate.TooManyAttemptsError](err); ok {
				return web.Fail(tooMany.On(
					"code",
					"Too many verification attempts. Please try again in :seconds seconds.",
				))
			}
			return web.Fail(err)
		}
	}

	ok, err := actions.VerifyMFAChallenge(r, userID, form.Code)
	if err != nil || !ok {
		_ = rate.Hit(r, userKey, userLimit)
		_ = rate.Hit(r, ipKey, ipLimit)
		return web.Invalid("code", "Invalid authentication or recovery code.")
	}

	user, err := model.Find[models.User](r, userID)
	if err != nil {
		return web.RedirectRoute("login")
	}

	remember, _ := r.Session().Get(SessionPendingRemember).(bool)
	r.Session().Forget(SessionPendingUserID)
	r.Session().Forget(SessionPendingRemember)
	_ = rate.Clear(r, userKey)

	if err := auth.Login(r, &user, remember); err != nil {
		return web.Fail(err)
	}

	return auth.RedirectIntendedRoute("dashboard")
}

func pendingUserID(r *web.Request) int64 {
	raw := r.Session().Get(SessionPendingUserID)
	switch v := raw.(type) {
	case int64:
		return v
	case float64:
		return int64(v)
	case int:
		return int64(v)
	default:
		return 0
	}
}
