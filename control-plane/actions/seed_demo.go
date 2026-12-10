package actions

import (
	"context"
	"fmt"

	"app/models"
)

// starterText holds the human-readable starter content in each UI language.
// Keys, variation keys and rule attributes stay the same in every language.
type starterText struct {
	ProjectDesc, AIName, AIDesc, AIRule                      string
	PricingName, PricingDesc, Control, Annual, Usage, BRRule string
	LegacyName, LegacyDesc                                   string
}

var starterTexts = map[string]starterText{
	"en": {
		ProjectDesc: "SaaS billing and checkout platform controlled by FlagForge",
		AIName:      "AI Checkout Flow",
		AIDesc:      "Progressive canary rollout for AI-assisted checkout flow",
		AIRule:      "Pro & Enterprise plans receive early access",
		PricingName: "Pricing Page Experiment",
		PricingDesc: "Deterministic multivariate pricing experiment across cohorts",
		Control:     "Control (Monthly)",
		Annual:      "Annual First",
		Usage:       "Usage Based",
		BRRule:      "Brazil enterprise pilot uses usage-based tier",
		LegacyName:  "Legacy CSV Export v1",
		LegacyDesc:  "Emergency kill switch for deprecated CSV v1 exporter",
	},
	"pt-BR": {
		ProjectDesc: "Plataforma SaaS de cobrança e checkout controlada pelo FlagForge",
		AIName:      "Checkout com IA",
		AIDesc:      "Rollout canário progressivo do checkout assistido por IA",
		AIRule:      "Planos Pro e Enterprise recebem acesso antecipado",
		PricingName: "Experimento da Página de Preços",
		PricingDesc: "Experimento multivariado e determinístico de preços entre coortes",
		Control:     "Controle (Mensal)",
		Annual:      "Anual Primeiro",
		Usage:       "Por Uso",
		BRRule:      "Piloto enterprise no Brasil usa o plano por uso",
		LegacyName:  "Exportação CSV Legada v1",
		LegacyDesc:  "Kill switch de emergência do exportador CSV v1 descontinuado",
	},
}

// SeedStarterWorkspace creates the "Acme SaaS" project with three demo flags,
// written in locale ("pt-BR" or "en"; anything else falls back to English).
func SeedStarterWorkspace(ctx context.Context, user *models.User, slug, locale string) (CreatedProjectResult, error) {
	text, ok := starterTexts[locale]
	if !ok {
		text = starterTexts["en"]
	}

	desc := text.ProjectDesc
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

	aiDesc := text.AIDesc
	if _, err := CreateFlag(ctx, prodEnv, user, FlagInput{
		Key:              "ai-checkout",
		Name:             text.AIName,
		Description:      &aiDesc,
		Kind:             models.FlagKindBoolean,
		Enabled:          true,
		DefaultVariation: "false",
		RolloutPercent:   25,
		Rules: []models.TargetingRule{
			{
				ID:             "rule-pro-early-access",
				Description:    text.AIRule,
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

	pricingDesc := text.PricingDesc
	if _, err := CreateFlag(ctx, prodEnv, user, FlagInput{
		Key:              "pricing-experiment",
		Name:             text.PricingName,
		Description:      &pricingDesc,
		Kind:             models.FlagKindMultivariate,
		Enabled:          true,
		DefaultVariation: "control",
		RolloutPercent:   100,
		Variations: []models.Variation{
			{Key: "control", Label: text.Control, Weight: 50},
			{Key: "annual-first", Label: text.Annual, Weight: 30},
			{Key: "usage-based", Label: text.Usage, Weight: 20},
		},
		Rules: []models.TargetingRule{
			{
				ID:             "rule-br-cohort",
				Description:    text.BRRule,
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

	legacyDesc := text.LegacyDesc
	if _, err := CreateFlag(ctx, prodEnv, user, FlagInput{
		Key:              "legacy-export-v1",
		Name:             text.LegacyName,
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
