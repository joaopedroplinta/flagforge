package feature_test

import (
	"encoding/json"
	"fmt"
	"net/url"
	"testing"

	"go.laravel.com/db"
	"go.laravel.com/model"
	"go.laravel.com/workflowtest"

	"app/actions"
	"app/database/factories"
	"app/models"
	"app/services"
	"app/tests"
	"app/workflows"
)

func TestGuestsCannotAccessDashboard(t *testing.T) {
	client := tests.New(t)

	client.Get("/dashboard").AssertRedirect("/login")
}

func TestUserRegistrationSeedsStarterWorkspaceAndPublishesSnapshots(t *testing.T) {
	client := tests.New(t)
	pub := services.From(client.Context()).Snapshots.(*services.MemorySnapshotPublisher)

	client.Post("/register", url.Values{
		"name":                  {"Ada Lovelace"},
		"email":                 {"ada@flagforge.dev"},
		"password":              {"Super-Secret-9"},
		"password_confirmation": {"Super-Secret-9"},
	}).AssertRedirect("/dashboard")

	client.AssertDatabaseHas("users", db.Values{"email": "ada@flagforge.dev"})
	client.AssertDatabaseHas("projects", db.Values{"name": "Acme SaaS"})
	client.AssertDatabaseHas("feature_flags", db.Values{"key": "ai-checkout"})
	client.AssertDatabaseHas("plan_quotas", db.Values{"plan_key": "free"})

	if len(pub.Snapshots) != 3 {
		t.Fatalf("expected 3 environment snapshots published, got %d", len(pub.Snapshots))
	}
}

func TestLoginIsThrottledAfterRepeatedFailures(t *testing.T) {
	client := tests.New(t)
	user := client.Create(factories.User)

	for range 5 {
		client.Post("/login", url.Values{
			"email":    {user.Email},
			"password": {"wrong-password"},
		}).AssertRedirect("/")
	}

	client.PostJSON("/login", map[string]any{
		"email":    user.Email,
		"password": "wrong-password",
	}).AssertStatus(422)
}

func TestFlagLifecycleAuditAndRollback(t *testing.T) {
	client := tests.New(t)
	user := client.Create(factories.User)
	pub := services.From(client.Context()).Snapshots.(*services.MemorySnapshotPublisher)

	created, err := actions.CreateProjectWithDefaults(client.Context(), &user, "Payments", "payments-core", nil)
	if err != nil {
		t.Fatal(err)
	}
	prod := created.Environments[0]

	expectedRedirect := fmt.Sprintf("/dashboard?project=%d&env=%d", created.Project.ID, prod.ID)

	client.ActingAs(&user).PostJSON(fmt.Sprintf("/environments/%d/flags", prod.ID), map[string]any{
		"key":               "smart-retry",
		"name":              "Smart Retry",
		"kind":              "boolean",
		"enabled":           true,
		"default_variation": "false",
		"rollout_percent":   20,
		"rules": []map[string]any{
			{
				"id":              "r1",
				"description":     "Pro gets smart retry",
				"attribute":       "plan",
				"operator":        "eq",
				"values":          []string{"pro"},
				"variation":       "true",
				"rollout_percent": 100,
			},
		},
	}).AssertRedirect(expectedRedirect)

	flag, err := model.Query[models.FeatureFlag]().
		WhereEq("environment_id", prod.ID).
		WhereEq("key", "smart-retry").
		First(client.Context())
	if err != nil {
		t.Fatal(err)
	}

	rawSnap, ok := pub.Snapshots[prod.APIKeyHash]
	if !ok {
		t.Fatal("expected snapshot to be published for prod environment")
	}
	var snap actions.EnvironmentSnapshot
	if err := json.Unmarshal(rawSnap, &snap); err != nil {
		t.Fatal(err)
	}
	if !snap.Flags["smart-retry"].Enabled || snap.Flags["smart-retry"].RolloutPercent != 20 {
		t.Fatalf("unexpected snapshot flag state: %+v", snap.Flags["smart-retry"])
	}

	client.ActingAs(&user).Post(fmt.Sprintf("/flags/%d/toggle", flag.ID), nil).AssertRedirect(expectedRedirect)

	toggled, err := model.Find[models.FeatureFlag](client.Context(), flag.ID)
	if err != nil {
		t.Fatal(err)
	}
	if toggled.Enabled {
		t.Fatal("expected flag to be disabled after toggle")
	}

	toggleAudit, err := model.Query[models.AuditLog]().
		WhereEq("action", "flag.toggled").
		WhereEq("target_id", flag.ID).
		First(client.Context())
	if err != nil {
		t.Fatal(err)
	}

	client.ActingAs(&user).Post(fmt.Sprintf("/audit-logs/%d/rollback", toggleAudit.ID), nil).AssertRedirect(expectedRedirect)

	restored, err := model.Find[models.FeatureFlag](client.Context(), flag.ID)
	if err != nil {
		t.Fatal(err)
	}
	if !restored.Enabled {
		t.Fatal("expected rollback to restore enabled=true state")
	}
}

func TestCrossTenantAccessReturnsNotFound(t *testing.T) {
	client := tests.New(t)
	owner := client.Create(factories.User)
	intruder := client.Create(factories.User)

	created, err := actions.SeedStarterWorkspace(client.Context(), &owner, "owner-saas", "en")
	if err != nil {
		t.Fatal(err)
	}
	prod := created.Environments[0]

	flag, err := model.Query[models.FeatureFlag]().WhereEq("environment_id", prod.ID).First(client.Context())
	if err != nil {
		t.Fatal(err)
	}

	client.ActingAs(&intruder).Post(fmt.Sprintf("/flags/%d/toggle", flag.ID), nil).AssertNotFound()
	client.ActingAs(&intruder).Post(fmt.Sprintf("/environments/%d/api-keys", prod.ID), nil).AssertNotFound()
	client.ActingAs(&intruder).Delete(fmt.Sprintf("/projects/%d", created.Project.ID)).AssertNotFound()
}

func TestAPIKeyRotationInvalidatesPreviousHashAndPublishesNew(t *testing.T) {
	client := tests.New(t)
	user := client.Create(factories.User)
	pub := services.From(client.Context()).Snapshots.(*services.MemorySnapshotPublisher)

	created, err := actions.CreateProjectWithDefaults(client.Context(), &user, "Billing", "billing-core", nil)
	if err != nil {
		t.Fatal(err)
	}
	prod := created.Environments[0]
	oldHash := prod.APIKeyHash

	client.ActingAs(&user).Post(fmt.Sprintf("/environments/%d/api-keys", prod.ID), nil).
		AssertRedirect(fmt.Sprintf("/dashboard?project=%d&env=%d", created.Project.ID, prod.ID))

	updated, err := model.Find[models.Environment](client.Context(), prod.ID)
	if err != nil {
		t.Fatal(err)
	}
	if updated.APIKeyHash == oldHash {
		t.Fatal("expected rotated API key hash to change")
	}
	if _, stillPresent := pub.Snapshots[oldHash]; stillPresent {
		t.Fatal("expected old hash to be invalidated in snapshot store")
	}
	if _, hasNew := pub.Snapshots[updated.APIKeyHash]; !hasNew {
		t.Fatal("expected new hash to be published in snapshot store")
	}
}

func TestStartingRolloutDispatchesDurableWorkflow(t *testing.T) {
	client := tests.New(t)
	user := client.Create(factories.User)
	started := workflowtest.New(client)

	created, err := actions.SeedStarterWorkspace(client.Context(), &user, "rollout-saas", "en")
	if err != nil {
		t.Fatal(err)
	}
	flag, err := model.Query[models.FeatureFlag]().WhereEq("environment_id", created.Environments[0].ID).First(client.Context())
	if err != nil {
		t.Fatal(err)
	}

	client.ActingAs(&user).PostJSON(fmt.Sprintf("/flags/%d/rollouts", flag.ID), map[string]any{
		"steps":                  []int{10, 50, 100},
		"interval_seconds":       30,
		"max_error_rate_percent": 5,
	}).AssertRedirect(fmt.Sprintf("/dashboard?project=%d&env=%d", created.Project.ID, created.Environments[0].ID))

	started.AssertStarted(func(w workflows.ProgressiveRollout) bool {
		return w.FlagID == flag.ID && len(w.Steps) == 3
	})
}

func TestPlaygroundRejectsForeignTenantAPIKey(t *testing.T) {
	client := tests.New(t)
	owner := client.Create(factories.User)
	intruder := client.Create(factories.User)

	created, err := actions.SeedStarterWorkspace(client.Context(), &owner, "owner-pg-saas", "en")
	if err != nil {
		t.Fatal(err)
	}
	ownerProdKey := created.RawAPIKeys["prod"]

	client.ActingAs(&intruder).PostJSON("/playground/evaluate", map[string]any{
		"api_key":   ownerProdKey,
		"flag_key":  "ai-checkout",
		"user_id":   "u-1",
		"tenant_id": "t-1",
		"plan":      "free",
	}).AssertNotFound()
}

func TestVersionEndpointIsNotExposedAndSecurityHeadersAreSet(t *testing.T) {
	client := tests.New(t)

	client.Get("/api/version").AssertNotFound()

	res := client.Get("/login")
	res.AssertOK()
	res.AssertHeader("X-Frame-Options", "DENY")
	res.AssertHeader("X-Content-Type-Options", "nosniff")
	res.AssertHeader("Referrer-Policy", "strict-origin-when-cross-origin")
}

func TestRegistrationSeedsStarterFlagsInChosenLocale(t *testing.T) {
	client := tests.New(t)

	client.Post("/register", url.Values{
		"name":                  {"Grace Hopper"},
		"email":                 {"grace@flagforge.dev"},
		"password":              {"Super-Secret-9"},
		"password_confirmation": {"Super-Secret-9"},
		"locale":                {"pt-BR"},
	}).AssertRedirect("/dashboard")

	client.AssertDatabaseHas("feature_flags", db.Values{"key": "ai-checkout", "name": "Checkout com IA"})
}

func TestRegistrationRejectsCommonWeakAndEmailDerivedPasswords(t *testing.T) {
	client := tests.New(t)

	client.PostJSON("/register", map[string]any{
		"name":                  "Weak User",
		"email":                 "weak@flagforge.dev",
		"password":              "password1234",
		"password_confirmation": "password1234",
	}).AssertStatus(422)

	client.PostJSON("/register", map[string]any{
		"name":                  "Email Derived",
		"email":                 "operator@flagforge.dev",
		"password":              "operator-2026-pass",
		"password_confirmation": "operator-2026-pass",
	}).AssertStatus(422)

	client.PostJSON("/register", map[string]any{
		"name":                  "No Symbol",
		"email":                 "nosymbol@flagforge.dev",
		"password":              "Abcdefg12",
		"password_confirmation": "Abcdefg12",
	}).AssertStatus(422)
}

func TestFlagPromotionCopiesConfigAndRejectsForeignEnv(t *testing.T) {
	client := tests.New(t)
	owner := client.Create(factories.User)
	intruder := client.Create(factories.User)
	pub := services.From(client.Context()).Snapshots.(*services.MemorySnapshotPublisher)

	created, err := actions.SeedStarterWorkspace(client.Context(), &owner, "promo-saas", "en")
	if err != nil {
		t.Fatal(err)
	}
	otherCreated, err := actions.SeedStarterWorkspace(client.Context(), &intruder, "other-promo-saas", "en")
	if err != nil {
		t.Fatal(err)
	}

	prod := created.Environments[0]
	staging := created.Environments[1]
	foreignEnv := otherCreated.Environments[0]

	flag, err := model.Query[models.FeatureFlag]().
		WhereEq("environment_id", prod.ID).
		WhereEq("key", "ai-checkout").
		First(client.Context())
	if err != nil {
		t.Fatal(err)
	}

	// Cross-tenant target environment must return 404.
	client.ActingAs(&owner).PostJSON(fmt.Sprintf("/flags/%d/promote", flag.ID), map[string]any{
		"target_environment_id": foreignEnv.ID,
	}).AssertNotFound()

	// Valid promotion from prod to staging creates/updates flag and publishes snapshot.
	client.ActingAs(&owner).PostJSON(fmt.Sprintf("/flags/%d/promote", flag.ID), map[string]any{
		"target_environment_id": staging.ID,
	}).AssertRedirect(fmt.Sprintf("/dashboard?project=%d&env=%d", created.Project.ID, staging.ID))

	promoted, err := model.Query[models.FeatureFlag]().
		WhereEq("environment_id", staging.ID).
		WhereEq("key", "ai-checkout").
		First(client.Context())
	if err != nil {
		t.Fatalf("expected promoted flag in staging: %v", err)
	}
	if promoted.RolloutPercent != flag.RolloutPercent || promoted.Enabled != flag.Enabled {
		t.Fatalf("promoted flag mismatch: got enabled=%t rollout=%d", promoted.Enabled, promoted.RolloutPercent)
	}
	if _, ok := pub.Snapshots[staging.APIKeyHash]; !ok {
		t.Fatal("expected staging snapshot to be published after promotion")
	}
}

func TestWebhooksRejectSSRFAndSignPayloads(t *testing.T) {
	client := tests.New(t)
	user := client.Create(factories.User)

	created, err := actions.SeedStarterWorkspace(client.Context(), &user, "wh-saas", "en")
	if err != nil {
		t.Fatal(err)
	}

	// SSRF attempts (http, localhost, private IP, link-local metadata IP) must be rejected.
	for _, badURL := range []string{
		"http://example.com/hook",
		"https://localhost/hook",
		"https://127.0.0.1/hook",
		"https://169.254.169.254/latest/meta-data",
		"https://10.0.0.5/internal",
	} {
		client.ActingAs(&user).PostJSON(fmt.Sprintf("/projects/%d/webhooks", created.Project.ID), map[string]any{
			"name":   "Bad Hook",
			"url":    badURL,
			"events": []string{"flag.toggled"},
		}).AssertStatus(422)
	}

	// Valid HTTPS public endpoint is created with encrypted secret.
	client.ActingAs(&user).PostJSON(fmt.Sprintf("/projects/%d/webhooks", created.Project.ID), map[string]any{
		"name":   "Ops Alerts",
		"url":    "https://hooks.example.com/flagforge",
		"events": []string{"flag.toggled", "rollout.aborted"},
	}).AssertRedirect(fmt.Sprintf("/dashboard?project=%d", created.Project.ID))

	client.AssertDatabaseHas("project_webhooks", db.Values{
		"project_id": created.Project.ID,
		"name":       "Ops Alerts",
	})

	sig := actions.SignWebhookPayload("whsec_test", 1700000000, []byte(`{"event":"flag.toggled"}`))
	if len(sig) < 70 {
		t.Fatalf("expected timestamped HMAC-SHA256 signature, got %q", sig)
	}
}

func TestMFAEnrollmentAndLoginChallengeFlow(t *testing.T) {
	client := tests.New(t)
	user := client.Create(factories.User)

	setup, err := actions.BeginMFASetup(client.Context(), &user)
	if err != nil {
		t.Fatal(err)
	}

	code, err := actions.GenerateTOTPCode(setup.Secret, client.Now())
	if err != nil {
		t.Fatal(err)
	}

	recoveryCodes, err := actions.ConfirmMFASetup(client.Context(), &user, code)
	if err != nil {
		t.Fatalf("confirm MFA failed: %v", err)
	}
	if len(recoveryCodes) != 8 {
		t.Fatalf("expected 8 recovery codes, got %d", len(recoveryCodes))
	}
	if !actions.IsMFAEnabled(client.Context(), user.ID) {
		t.Fatal("expected MFA to be enabled after confirmation")
	}

	// Login with valid password must redirect to /mfa-challenge rather than /dashboard.
	client.Post("/login", url.Values{
		"email":    {user.Email},
		"password": {"password"},
	}).AssertRedirect("/mfa-challenge")

	// Submitting wrong MFA code fails validation.
	client.PostJSON("/mfa-challenge", map[string]any{
		"code": "000000",
	}).AssertStatus(422)

	// Submitting a valid one-time recovery code completes sign-in to /dashboard.
	client.Post("/mfa-challenge", url.Values{
		"code": {recoveryCodes[0]},
	}).AssertRedirect("/dashboard")

	// Reusing the same recovery code must fail because it was consumed.
	reused, err := actions.VerifyMFAChallenge(client.Context(), user.ID, recoveryCodes[0])
	if err != nil {
		t.Fatal(err)
	}
	if reused {
		t.Fatal("expected consumed recovery code to be rejected on reuse")
	}
}
