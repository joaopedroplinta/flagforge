package playground

import (
	"bytes"
	"crypto/rand"
	"encoding/hex"
	"encoding/json"
	"fmt"
	"io"
	"net/http"
	"time"

	"go.laravel.com/model"
	"go.laravel.com/validation"
	"go.laravel.com/validation/rule"
	"go.laravel.com/web"

	"app/actions"
	"app/models"
	"app/services"
)

type EvaluateRequest struct {
	APIKey     string            `json:"api_key"`
	FlagKey    string            `json:"flag_key"`
	UserID     string            `json:"user_id"`
	TenantID   string            `json:"tenant_id"`
	Plan       string            `json:"plan"`
	Attributes map[string]string `json:"attributes"`
}

func (f *EvaluateRequest) Rules() validation.Rules {
	return validation.For(f,
		rule.Field(&f.APIKey, rule.Required, rule.Min(10), rule.Max(160)),
		rule.Field(&f.FlagKey, rule.Required, rule.Min(2), rule.Max(80), rule.AlphaDash, rule.ASCII),
		rule.Field(&f.UserID, rule.Required, rule.Max(120)),
		rule.Field(&f.TenantID, rule.Required, rule.Max(80)),
		rule.Field(&f.Plan, rule.Required, rule.Max(40)),
		rule.Field(&f.Attributes, rule.Max(32)),
	)
}

var evalHTTPClient = &http.Client{
	Timeout: 5 * time.Second,
	CheckRedirect: func(*http.Request, []*http.Request) error {
		return http.ErrUseLastResponse
	},
}

func Store(r *web.Request) *web.Response {
	user := models.CurrentUser(r)
	if user == nil {
		return web.JSON(map[string]any{
			"reachable": false,
			"error":     "Authentication required.",
		}).WithStatus(http.StatusUnauthorized)
	}

	form, err := r.Validate[EvaluateRequest]()
	if err != nil {
		return web.Fail(err)
	}

	// Enforce tenant ownership: only forward API keys belonging to one of the
	// authenticated operator's own environments.
	keyHash := actions.HashAPIKey(form.APIKey)
	env, err := model.Query[models.Environment]().
		WhereEq("api_key_hash", keyHash).
		First(r)
	if err != nil {
		return web.JSON(map[string]any{
			"reachable": false,
			"error":     "Environment API key was not found in your workspace.",
		}).WithStatus(http.StatusNotFound)
	}

	if _, err := actions.FindOwnedProject(r, user, env.ProjectID); err != nil {
		return web.JSON(map[string]any{
			"reachable": false,
			"error":     "Environment API key was not found in your workspace.",
		}).WithStatus(http.StatusNotFound)
	}

	payload, err := json.Marshal(map[string]any{
		"flag_key":   form.FlagKey,
		"user_id":    form.UserID,
		"tenant_id":  form.TenantID,
		"plan":       form.Plan,
		"attributes": form.Attributes,
	})
	if err != nil {
		return web.Fail(err)
	}

	endpoint := services.From(r).EvalEngineURL + "/api/v1/evaluate"
	req, err := http.NewRequestWithContext(r, http.MethodPost, endpoint, bytes.NewReader(payload))
	if err != nil {
		return web.Fail(err)
	}
	req.Header.Set("Content-Type", "application/json")
	req.Header.Set("Accept", "application/json")
	req.Header.Set("X-API-Key", form.APIKey)

	traceparent := r.Header.Get("Traceparent")
	if traceparent == "" {
		traceparent = newTraceparent()
	}
	req.Header.Set("Traceparent", traceparent)

	started := time.Now()
	resp, err := evalHTTPClient.Do(req)
	latencyMs := float64(time.Since(started).Microseconds()) / 1000.0
	if err != nil {
		return web.JSON(map[string]any{
			"reachable":  false,
			"status":     http.StatusBadGateway,
			"latency_ms": latencyMs,
			"error":      "Evaluation Engine is currently unreachable.",
		}).WithStatus(http.StatusBadGateway)
	}
	defer resp.Body.Close()

	bodyBytes, _ := io.ReadAll(io.LimitReader(resp.Body, 64*1024))
	var parsed any
	if err := json.Unmarshal(bodyBytes, &parsed); err != nil {
		parsed = map[string]string{"raw": string(bodyBytes)}
	}

	return web.JSON(map[string]any{
		"reachable":  true,
		"status":     resp.StatusCode,
		"latency_ms": latencyMs,
		"headers": map[string]string{
			"x-ratelimit-limit":     resp.Header.Get("X-RateLimit-Limit"),
			"x-ratelimit-remaining": resp.Header.Get("X-RateLimit-Remaining"),
			"x-quota-limit":         resp.Header.Get("X-Quota-Limit"),
			"x-quota-used":          resp.Header.Get("X-Quota-Used"),
			"x-snapshot-version":    resp.Header.Get("X-Snapshot-Version"),
			"x-cache-layer":         resp.Header.Get("X-Cache-Layer"),
			"traceparent":           traceparent,
			"retry-after":           resp.Header.Get("Retry-After"),
		},
		"body": parsed,
	})
}

func newTraceparent() string {
	var traceID [16]byte
	var spanID [8]byte
	_, _ = rand.Read(traceID[:])
	_, _ = rand.Read(spanID[:])
	return fmt.Sprintf("00-%s-%s-01", hex.EncodeToString(traceID[:]), hex.EncodeToString(spanID[:]))
}
