package dashboard

import (
	"sort"
	"time"

	"go.laravel.com/date"
	"go.laravel.com/inertia"
	"go.laravel.com/model"
	"go.laravel.com/web"

	"app/actions"
	"app/models"
	"app/services"
)

type Filters struct {
	ProjectID int64 `query:"project" json:"project"`
	EnvID     int64 `query:"env" json:"env"`
}

type MetricsSummary struct {
	TotalHits    int64 `json:"total_hits"`
	TotalBlocked int64 `json:"total_blocked"`
	TotalErrors  int64 `json:"total_errors"`
}

type FlagMetricRow struct {
	FlagKey      string `json:"flag_key"`
	Variation    string `json:"variation"`
	HitCount     int64  `json:"hit_count"`
	BlockedCount int64  `json:"blocked_count"`
	ErrorCount   int64  `json:"error_count"`
}

type TenantUsageRow struct {
	TenantID     string `json:"tenant_id"`
	PlanKey      string `json:"plan_key"`
	HitCount     int64  `json:"hit_count"`
	BlockedCount int64  `json:"blocked_count"`
}

type HourlyMetricPoint struct {
	Hour         string `json:"hour"`
	Label        string `json:"label"`
	HitCount     int64  `json:"hit_count"`
	BlockedCount int64  `json:"blocked_count"`
	ErrorCount   int64  `json:"error_count"`
}

func Show(r *web.Request) *web.Response {
	user := models.CurrentUser(r)

	var filters Filters
	_ = r.QueryInto(&filters)

	projects, err := model.Query[models.Project]().
		WhereEq("user_id", user.ID).
		With("environments").
		OrderBy("created_at").
		Limit(50).
		Get(r)
	if err != nil {
		return web.Fail(err)
	}

	var activeProject *models.Project
	var activeEnv *models.Environment

	if len(projects) > 0 {
		for i := range projects {
			if filters.ProjectID > 0 && projects[i].ID == filters.ProjectID {
				activeProject = &projects[i]
				break
			}
		}
		if activeProject == nil {
			activeProject = &projects[0]
		}

		for i := range activeProject.Environments {
			if filters.EnvID > 0 && activeProject.Environments[i].ID == filters.EnvID {
				activeEnv = &activeProject.Environments[i]
				break
			}
		}
		if activeEnv == nil && len(activeProject.Environments) > 0 {
			for i := range activeProject.Environments {
				if activeProject.Environments[i].Key == "prod" {
					activeEnv = &activeProject.Environments[i]
					break
				}
			}
			if activeEnv == nil {
				activeEnv = &activeProject.Environments[0]
			}
		}
	}

	flags := []models.FeatureFlag{}
	quotas := []models.PlanQuota{}
	rollouts := []models.RolloutSchedule{}
	auditLogs := []models.AuditLog{}
	webhooks := []models.ProjectWebhook{}
	metricsSummary := MetricsSummary{}
	flagMetrics := []FlagMetricRow{}
	tenantUsage := []TenantUsageRow{}
	hourlyMetrics := []HourlyMetricPoint{}
	mfaEnabled := actions.IsMFAEnabled(r, user.ID)

	if activeProject != nil {
		webhooks, err = model.Query[models.ProjectWebhook]().
			WhereEq("project_id", activeProject.ID).
			Latest("created_at").
			Limit(20).
			Get(r)
		if err != nil {
			return web.Fail(err)
		}
	}

	if activeEnv != nil {
		flags, err = model.Query[models.FeatureFlag]().
			WhereEq("environment_id", activeEnv.ID).
			OrderBy("key").
			Limit(100).
			Get(r)
		if err != nil {
			return web.Fail(err)
		}

		quotas, err = model.Query[models.PlanQuota]().
			WhereEq("environment_id", activeEnv.ID).
			OrderBy("plan_key").
			Limit(20).
			Get(r)
		if err != nil {
			return web.Fail(err)
		}

		if len(flags) > 0 {
			rollouts, err = model.Query[models.RolloutSchedule]().
				WhereIn("feature_flag_id", model.Keys(flags)).
				Latest("created_at").
				Limit(20).
				Get(r)
			if err != nil {
				return web.Fail(err)
			}
		}

		auditLogs, err = model.Query[models.AuditLog]().
			WhereEq("project_id", activeProject.ID).
			Latest("created_at").
			Limit(30).
			Get(r)
		if err != nil {
			return web.Fail(err)
		}

		since := date.Now(r).Add(-24 * time.Hour)
		rawMetrics, err := model.Query[models.EvaluationMetric]().
			WhereEq("environment_id", activeEnv.ID).
			WhereGe("bucket_hour", since).
			Limit(500).
			Get(r)
		if err != nil {
			return web.Fail(err)
		}

		byFlagVar := map[string]*FlagMetricRow{}
		byTenant := map[string]*TenantUsageRow{}
		byHour := map[string]*HourlyMetricPoint{}

		nowHour := date.Now(r).UTC().Truncate(time.Hour)
		for i := 23; i >= 0; i-- {
			slot := nowHour.Add(-time.Duration(i) * time.Hour)
			key := slot.Format(time.RFC3339)
			byHour[key] = &HourlyMetricPoint{
				Hour:  key,
				Label: slot.Format("15:04"),
			}
		}

		for _, m := range rawMetrics {
			metricsSummary.TotalHits += m.HitCount
			metricsSummary.TotalBlocked += m.BlockedCount
			metricsSummary.TotalErrors += m.ErrorCount

			fvKey := m.FlagKey + "::" + m.Variation
			row, ok := byFlagVar[fvKey]
			if !ok {
				row = &FlagMetricRow{FlagKey: m.FlagKey, Variation: m.Variation}
				byFlagVar[fvKey] = row
			}
			row.HitCount += m.HitCount
			row.BlockedCount += m.BlockedCount
			row.ErrorCount += m.ErrorCount

			tKey := m.TenantID + "::" + m.PlanKey
			tRow, ok := byTenant[tKey]
			if !ok {
				tRow = &TenantUsageRow{TenantID: m.TenantID, PlanKey: m.PlanKey}
				byTenant[tKey] = tRow
			}
			tRow.HitCount += m.HitCount
			tRow.BlockedCount += m.BlockedCount

			hKey := m.BucketHour.UTC().Truncate(time.Hour).Format(time.RFC3339)
			if hRow, ok := byHour[hKey]; ok {
				hRow.HitCount += m.HitCount
				hRow.BlockedCount += m.BlockedCount
				hRow.ErrorCount += m.ErrorCount
			}
		}

		for _, row := range byFlagVar {
			flagMetrics = append(flagMetrics, *row)
		}
		for _, row := range byTenant {
			tenantUsage = append(tenantUsage, *row)
		}
		for _, row := range byHour {
			hourlyMetrics = append(hourlyMetrics, *row)
		}
		sort.Slice(hourlyMetrics, func(i, j int) bool {
			return hourlyMetrics[i].Hour < hourlyMetrics[j].Hour
		})
	}

	return inertia.Render("Dashboard", inertia.Props{
		"projects":       projects,
		"activeProject":  activeProject,
		"activeEnv":      activeEnv,
		"flags":          flags,
		"quotas":         quotas,
		"rollouts":       rollouts,
		"auditLogs":      auditLogs,
		"webhooks":       webhooks,
		"mfaEnabled":     mfaEnabled,
		"metricsSummary": metricsSummary,
		"flagMetrics":    flagMetrics,
		"tenantUsage":    tenantUsage,
		"hourlyMetrics":  hourlyMetrics,
		"evalEngineUrl":  services.From(r).EvalEngineURL,
	})
}
