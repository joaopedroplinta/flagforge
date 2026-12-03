package flags

import (
	"fmt"

	"go.laravel.com/db"
	"go.laravel.com/inertia"
	"go.laravel.com/validation"
	"go.laravel.com/validation/rule"
	"go.laravel.com/web"

	"app/actions"
	"app/models"
)

type StoreFlag struct {
	Key              string                 `json:"key" transform:"lowercase"`
	Name             string                 `json:"name"`
	Description      *string                `json:"description"`
	Kind             models.FlagKind        `json:"kind"`
	Enabled          bool                   `json:"enabled"`
	DefaultVariation string                 `json:"default_variation"`
	RolloutPercent   int                    `json:"rollout_percent"`
	Variations     []models.Variation     `json:"variations"`
	TargetingRules []models.TargetingRule `json:"rules"`
}

func (f *StoreFlag) Rules() validation.Rules {
	return validation.For(f,
		rule.Field(&f.Key, rule.Required, rule.Min(2), rule.Max(80), rule.AlphaDash, rule.ASCII),
		rule.Field(&f.Name, rule.Required, rule.Min(2), rule.Max(120)),
		rule.Field(&f.Description, rule.Max(500)),
		rule.Field(&f.Kind, rule.Required, rule.In(models.FlagKindBoolean, models.FlagKindMultivariate)),
		rule.Field(&f.DefaultVariation, rule.Required, rule.Max(64)),
		rule.Field(&f.RolloutPercent, rule.Between(0, 100)),
	)
}

type UpdateFlag struct {
	Name             string                 `json:"name"`
	Description      *string                `json:"description"`
	Kind             models.FlagKind        `json:"kind"`
	Enabled          bool                   `json:"enabled"`
	DefaultVariation string                 `json:"default_variation"`
	RolloutPercent   int                    `json:"rollout_percent"`
	Variations     []models.Variation     `json:"variations"`
	TargetingRules []models.TargetingRule `json:"rules"`
}

func (f *UpdateFlag) Rules() validation.Rules {
	return validation.For(f,
		rule.Field(&f.Name, rule.Required, rule.Min(2), rule.Max(120)),
		rule.Field(&f.Description, rule.Max(500)),
		rule.Field(&f.Kind, rule.Required, rule.In(models.FlagKindBoolean, models.FlagKindMultivariate)),
		rule.Field(&f.DefaultVariation, rule.Required, rule.Max(64)),
		rule.Field(&f.RolloutPercent, rule.Between(0, 100)),
	)
}

func Store(r *web.Request) *web.Response {
	envID, err := r.PathInt("environment")
	if err != nil {
		return web.Fail(err)
	}

	user := models.CurrentUser(r)
	env, project, err := actions.FindOwnedEnvironment(r, user, envID)
	if err != nil {
		return web.Fail(err)
	}

	form, err := r.Validate[StoreFlag]()
	if err != nil {
		return web.Fail(err)
	}

	if invalid := validateRulesPayload(form.TargetingRules); len(invalid) > 0 {
		return web.InvalidErrors(invalid)
	}

	flag, err := actions.CreateFlag(r, &env, user, actions.FlagInput{
		Key:              form.Key,
		Name:             form.Name,
		Description:      form.Description,
		Kind:             form.Kind,
		Enabled:          form.Enabled,
		DefaultVariation: form.DefaultVariation,
		RolloutPercent:   form.RolloutPercent,
		Variations:       form.Variations,
		Rules:            form.TargetingRules,
	})
	if err != nil {
		if db.IsUniqueViolation(err) {
			return web.Invalid("key", "A flag with this key already exists in this environment.")
		}
		return web.Fail(err)
	}

	inertia.Flash(r, "toast", fmt.Sprintf("Flag %s created and published to Redis.", flag.Key))

	return web.Redirect(fmt.Sprintf("/dashboard?project=%d&env=%d", project.ID, env.ID))
}

func Update(r *web.Request) *web.Response {
	flagID, err := r.PathInt("flag")
	if err != nil {
		return web.Fail(err)
	}

	user := models.CurrentUser(r)
	flag, env, project, err := actions.FindOwnedFlag(r, user, flagID)
	if err != nil {
		return web.Fail(err)
	}

	form, err := r.Validate[UpdateFlag]()
	if err != nil {
		return web.Fail(err)
	}

	if invalid := validateRulesPayload(form.TargetingRules); len(invalid) > 0 {
		return web.InvalidErrors(invalid)
	}

	if err := actions.UpdateFlag(r, &env, &flag, user, actions.FlagInput{
		Name:             form.Name,
		Description:      form.Description,
		Kind:             form.Kind,
		Enabled:          form.Enabled,
		DefaultVariation: form.DefaultVariation,
		RolloutPercent:   form.RolloutPercent,
		Variations:       form.Variations,
		Rules:            form.TargetingRules,
	}); err != nil {
		return web.Fail(err)
	}

	inertia.Flash(r, "toast", fmt.Sprintf("Updated %s and synced snapshot v%d.", flag.Key, env.SnapshotVersion+1))

	return web.Redirect(fmt.Sprintf("/dashboard?project=%d&env=%d", project.ID, env.ID))
}

func Destroy(r *web.Request) *web.Response {
	flagID, err := r.PathInt("flag")
	if err != nil {
		return web.Fail(err)
	}

	user := models.CurrentUser(r)
	flag, env, project, err := actions.FindOwnedFlag(r, user, flagID)
	if err != nil {
		return web.Fail(err)
	}

	if err := actions.DeleteFlag(r, &env, &flag, user); err != nil {
		return web.Fail(err)
	}

	inertia.Flash(r, "toast", fmt.Sprintf("Deleted flag %s.", flag.Key))

	return web.Redirect(fmt.Sprintf("/dashboard?project=%d&env=%d", project.ID, env.ID))
}

func validateRulesPayload(rules []models.TargetingRule) validation.Errors {
	var invalid validation.Errors
	if len(rules) > 25 {
		invalid.Add("rules", "At most 25 targeting rules are allowed per flag.")
		return invalid
	}

	for i, rl := range rules {
		if rl.Attribute == "" || len(rl.Attribute) > 64 {
			invalid.Add(fmt.Sprintf("rules.%d.attribute", i), "Attribute must be between 1 and 64 characters.")
		}
		switch rl.Operator {
		case models.RuleOpEq, models.RuleOpNeq, models.RuleOpIn, models.RuleOpContains:
		default:
			invalid.Add(fmt.Sprintf("rules.%d.operator", i), "Operator must be eq, neq, in, or contains.")
		}
		if len(rl.Values) == 0 || len(rl.Values) > 50 {
			invalid.Add(fmt.Sprintf("rules.%d.values", i), "Provide between 1 and 50 values.")
		}
		if rl.Variation == "" || len(rl.Variation) > 64 {
			invalid.Add(fmt.Sprintf("rules.%d.variation", i), "Variation key is required.")
		}
		if rl.RolloutPercent < 0 || rl.RolloutPercent > 100 {
			invalid.Add(fmt.Sprintf("rules.%d.rollout_percent", i), "Rollout percent must be between 0 and 100.")
		}
	}

	return invalid
}
