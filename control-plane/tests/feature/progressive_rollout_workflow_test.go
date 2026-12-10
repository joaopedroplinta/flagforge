package feature_test

import (
	"testing"
	"time"

	"go.laravel.com/date"
	"go.laravel.com/db"
	"go.laravel.com/model"
	"go.laravel.com/workflowtest"

	"app/actions"
	"app/database/factories"
	"app/models"
	"app/tests"
	"app/workflows"
)

func TestProgressiveRolloutAdvancesThroughStepsAndCompletes(t *testing.T) {
	client := tests.New(t)
	user := client.Create(factories.User)

	created, err := actions.SeedStarterWorkspace(client.Context(), &user, "wf-happy-saas", "en")
	if err != nil {
		t.Fatal(err)
	}
	prod := created.Environments[0]
	flag, err := model.Query[models.FeatureFlag]().
		WhereEq("environment_id", prod.ID).
		WhereEq("key", "ai-checkout").
		First(client.Context())
	if err != nil {
		t.Fatal(err)
	}

	schedule := models.RolloutSchedule{
		FeatureFlagID:       flag.ID,
		UserID:              user.ID,
		Status:              models.RolloutStatusRunning,
		StepsJSON:           db.JSON[[]int]{V: []int{10, 50, 100}},
		IntervalSeconds:     60,
		MaxErrorRatePercent: 5,
		StartedAt:           date.Now(client.Context()),
	}
	if err := model.Create(client.Context(), &schedule); err != nil {
		t.Fatal(err)
	}

	run := workflowtest.Start(client, workflows.ProgressiveRollout{
		ScheduleID:          schedule.ID,
		FlagID:              flag.ID,
		EnvironmentID:       prod.ID,
		ProjectID:           created.Project.ID,
		UserID:              user.ID,
		Steps:               []int{10, 50, 100},
		IntervalSeconds:     60,
		MaxErrorRatePercent: 5,
	})

	run.AssertSleeping()
	f1, _ := model.Find[models.FeatureFlag](client.Context(), flag.ID)
	if f1.RolloutPercent != 10 {
		t.Fatalf("expected rollout_percent=10 after step 1, got %d", f1.RolloutPercent)
	}

	client.Travel(65 * time.Second)
	run.Advance().AssertSleeping()
	f2, _ := model.Find[models.FeatureFlag](client.Context(), flag.ID)
	if f2.RolloutPercent != 50 {
		t.Fatalf("expected rollout_percent=50 after step 2, got %d", f2.RolloutPercent)
	}

	client.Travel(65 * time.Second)
	run.Advance().AssertCompletedWith("completed")
	f3, _ := model.Find[models.FeatureFlag](client.Context(), flag.ID)
	if f3.RolloutPercent != 100 {
		t.Fatalf("expected rollout_percent=100 after final step, got %d", f3.RolloutPercent)
	}

	doneSchedule, _ := model.Find[models.RolloutSchedule](client.Context(), schedule.ID)
	if doneSchedule.Status != models.RolloutStatusCompleted {
		t.Fatalf("expected completed schedule, got %s", doneSchedule.Status)
	}
}

func TestProgressiveRolloutAbortsWhenErrorRateExceedsThreshold(t *testing.T) {
	client := tests.New(t)
	user := client.Create(factories.User)

	created, err := actions.SeedStarterWorkspace(client.Context(), &user, "wf-abort-saas", "en")
	if err != nil {
		t.Fatal(err)
	}
	prod := created.Environments[0]
	flag, err := model.Query[models.FeatureFlag]().
		WhereEq("environment_id", prod.ID).
		WhereEq("key", "ai-checkout").
		First(client.Context())
	if err != nil {
		t.Fatal(err)
	}

	schedule := models.RolloutSchedule{
		FeatureFlagID:       flag.ID,
		UserID:              user.ID,
		Status:              models.RolloutStatusRunning,
		StepsJSON:           db.JSON[[]int]{V: []int{10, 50, 100}},
		IntervalSeconds:     60,
		MaxErrorRatePercent: 5,
		StartedAt:           date.Now(client.Context()),
	}
	if err := model.Create(client.Context(), &schedule); err != nil {
		t.Fatal(err)
	}

	run := workflowtest.Start(client, workflows.ProgressiveRollout{
		ScheduleID:          schedule.ID,
		FlagID:              flag.ID,
		EnvironmentID:       prod.ID,
		ProjectID:           created.Project.ID,
		UserID:              user.ID,
		Steps:               []int{10, 50, 100},
		IntervalSeconds:     60,
		MaxErrorRatePercent: 5,
	})
	run.AssertSleeping()

	// Inject high error telemetry (20 errors out of 100 hits = 20% > 5%) before step 2...
	metric := models.EvaluationMetric{
		EnvironmentID: prod.ID,
		FlagKey:       flag.Key,
		Variation:     "true",
		TenantID:      "tenant-acme",
		PlanKey:       "pro",
		BucketHour:    date.Now(client.Context()).Truncate(time.Hour),
		HitCount:      100,
		ErrorCount:    20,
	}
	if err := model.Create(client.Context(), &metric); err != nil {
		t.Fatal(err)
	}

	client.Travel(65 * time.Second)
	run.Advance().AssertCompletedWith("aborted")

	rolledBack, _ := model.Find[models.FeatureFlag](client.Context(), flag.ID)
	if rolledBack.RolloutPercent != 0 {
		t.Fatalf("expected auto-abort to reset rollout_percent to 0, got %d", rolledBack.RolloutPercent)
	}

	abortedSchedule, _ := model.Find[models.RolloutSchedule](client.Context(), schedule.ID)
	if abortedSchedule.Status != models.RolloutStatusAborted {
		t.Fatalf("expected aborted status, got %s", abortedSchedule.Status)
	}
}
