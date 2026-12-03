package actions

import (
	"context"
	"fmt"

	"app/models"
)

func SeedStarterWorkspace(ctx context.Context, user *models.User, slug string) (CreatedProjectResult, error) {
	desc := "SaaS billing and checkout platform controlled by FlagForge"
	created, err := CreateProjectWithDefaults(ctx, user, "Acme SaaS", slug, &desc)
	if err != nil {
		return CreatedProjectResult{}, err
	}

	var prodEnv *models.Environment
	for i := range created.Environments {
		if created.Environments[i].Key == "prod" {
			prodEnv = &created.Environments[i]
			break
		}
	}
	if prodEnv == nil {
		return created, nil
	}

	aiDesc := "Progressive canary rollout for AI-assisted checkout flow"
	if _, err := CreateFlag(ctx, prodEnv, user, FlagInput{
		Key:              "ai-checkout",
		Name:             "AI Checkout Flow",
		Description:      &aiDesc,
		Kind:             models.FlagKindBoolean,
		Enabled:          true,
		DefaultVariation: "false",
		RolloutPercent:   25,
		Rules: []models.TargetingRule{
			{
				ID:             "rule-pro-early-access",
				Description:    "Pro & Enterprise plans receive early access",
				Attribute:      "plan",
				Operator:       models.RuleOpIn,
				Values:         []string{"pro", "enterprise"},
				Variation:      "true",
				RolloutPercent: 100,
			},
		},
	}); err != nil {
		return CreatedProjectResult{}, fmt.Errorf("seed ai-checkout flag: %w", err)
	}

	pricingDesc := "Deterministic multivariate pricing experiment across cohorts"
	if _, err := CreateFlag(ctx, prodEnv, user, FlagInput{
		Key:              "pricing-experiment",
		Name:             "Pricing Page Experiment",
		Description:      &pricingDesc,
		Kind:             models.FlagKindMultivariate,
		Enabled:          true,
		DefaultVariation: "control",
		RolloutPercent:   100,
		Variations: []models.Variation{
			{Key: "control", Label: "Control (Monthly)", Weight: 50},
			{Key: "annual-first", Label: "Annual First", Weight: 30},
			{Key: "usage-based", Label: "Usage Based", Weight: 20},
		},
		Rules: []models.TargetingRule{
			{
				ID:             "rule-br-cohort",
				Description:    "Brazil enterprise pilot uses usage-based tier",
				Attribute:      "region",
				Operator:       models.RuleOpEq,
				Values:         []string{"br"},
				Variation:      "usage-based",
				RolloutPercent: 100,
			},
		},
	}); err != nil {
		return CreatedProjectResult{}, fmt.Errorf("seed pricing-experiment flag: %w", err)
	}

	legacyDesc := "Emergency kill switch for deprecated CSV v1 exporter"
	if _, err := CreateFlag(ctx, prodEnv, user, FlagInput{
		Key:              "legacy-export-v1",
		Name:             "Legacy CSV Export v1",
		Description:      &legacyDesc,
		Kind:             models.FlagKindBoolean,
		Enabled:          false,
		DefaultVariation: "false",
		RolloutPercent:   0,
	}); err != nil {
		return CreatedProjectResult{}, fmt.Errorf("seed legacy-export-v1 flag: %w", err)
	}

	return created, nil
}
