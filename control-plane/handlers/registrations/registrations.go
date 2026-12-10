package registrations

import (
	"errors"
	"fmt"
	"strings"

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

// commonWeakPasswords blocks high-frequency breached/dictionary passwords locally
// before credentials can be accepted for operator accounts.
var commonWeakPasswords = map[string]struct{}{
	"password":      {},
	"password1":     {},
	"password123":   {},
	"password1234":  {},
	"12345678":      {},
	"123456789":     {},
	"1234567890":    {},
	"qwerty123":     {},
	"qwertyuiop":    {},
	"letmein123":    {},
	"welcome123":    {},
	"admin123":      {},
	"admin1234":     {},
	"iloveyou":      {},
	"flagforge":     {},
	"flagforge123":  {},
	"changeme123":   {},
	"passw0rd123":   {},
	"aaaaaaaaaaaa":  {},
	"000000000000":  {},
	"111111111111":  {},
	"abc123456789":  {},
}

type SignUp struct {
	Name                 string `json:"name"`
	Email                string `json:"email" transform:"lowercase"`
	Password             string `json:"password"`
	PasswordConfirmation string `json:"password_confirmation"`
	Locale               string `json:"locale"`
}

func (f *SignUp) Rules() validation.Rules {
	return validation.For(f,
		rule.Field(&f.Name, rule.Required, rule.Max(120)),
		rule.Field(&f.Email, rule.Required, rule.Email, rule.Max(255), model.Unique[models.User]()),
		rule.Field(&f.Password, rule.Required, rule.Password.Min(8).MixedCase().Numbers().Symbols(), hash.Password, rule.Confirmed),
	)
}

func isWeakOrBreachedPassword(password, email string) bool {
	lower := strings.ToLower(strings.TrimSpace(password))
	if _, blocked := commonWeakPasswords[lower]; blocked {
		return true
	}

	if email != "" {
		localPart := strings.ToLower(strings.Split(email, "@")[0])
		if len(localPart) >= 4 && strings.Contains(lower, localPart) {
			return true
		}
	}

	unique := make(map[rune]struct{}, len(lower))
	for _, r := range lower {
		unique[r] = struct{}{}
	}
	return len(unique) < 4
}

func Create(r *web.Request) *web.Response {
	return inertia.Render("Auth/Register")
}

func Store(r *web.Request) *web.Response {
	ipLimit := rate.PerMinute(5)
	globalLimit := rate.PerMinute(30)
	ipKey := "register:ip:" + r.IP()
	globalKey := "register:global"

	for _, check := range []struct {
		key   string
		limit rate.Limit
	}{
		{key: ipKey, limit: ipLimit},
		{key: globalKey, limit: globalLimit},
	} {
		if _, err := rate.Check(r, check.key, check.limit); err != nil {
			if tooMany, ok := errors.AsType[*rate.TooManyAttemptsError](err); ok {
				return web.Fail(tooMany.On(
					"email",
					"Too many registration attempts. Please try again in :seconds seconds.",
				))
			}
			return web.Fail(err)
		}
	}

	form, err := r.Validate[SignUp]()
	if err != nil {
		_ = rate.Hit(r, ipKey, ipLimit)
		_ = rate.Hit(r, globalKey, globalLimit)
		return web.Fail(err)
	}

	if isWeakOrBreachedPassword(form.Password, form.Email) {
		_ = rate.Hit(r, ipKey, ipLimit)
		_ = rate.Hit(r, globalKey, globalLimit)
		return web.Invalid(
			"password",
			"Choose a stronger passphrase not derived from your email or common breached passwords.",
		)
	}

	_ = rate.Hit(r, ipKey, ipLimit)
	_ = rate.Hit(r, globalKey, globalLimit)

	hashed, err := hash.Make(r, form.Password)
	if err != nil {
		return web.Fail(err)
	}

	user := models.User{
		Name:     form.Name,
		Email:    form.Email,
		Password: hashed,
	}
	if err := model.Create(r, &user); err != nil {
		return web.Fail(err)
	}

	created, err := actions.SeedStarterWorkspace(r, &user, fmt.Sprintf("acme-saas-%d", user.ID), form.Locale)
	if err != nil {
		return web.Fail(err)
	}

	if err := auth.Login(r, &user, false); err != nil {
		return web.Fail(err)
	}

	if rawKey, ok := created.RawAPIKeys["prod"]; ok {
		inertia.Flash(r, "revealedApiKey", map[string]string{
			"environment": "prod",
			"key":         rawKey,
		})
	}
	inertia.Flash(r, "toast", "Workspace ready. Copy your production API key now — it is only shown once.")

	return web.RedirectRoute("dashboard")
}
