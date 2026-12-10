package actions

import (
	"bytes"
	"context"
	"crypto/hmac"
	"crypto/rand"
	"crypto/sha256"
	"encoding/hex"
	"encoding/json"
	"errors"
	"fmt"
	"io"
	"net"
	"net/http"
	"net/netip"
	"net/url"
	"slices"
	"strings"
	"time"

	"go.laravel.com/crypt"
	"go.laravel.com/date"
	"go.laravel.com/db"
	"go.laravel.com/model"
	"go.laravel.com/queue"

	"app/models"
)

var AllowedWebhookEvents = []string{
	"flag.toggled",
	"flag.updated",
	"flag.promoted",
	"flag.rolled_back",
	"api_key.rotated",
	"rollout.aborted",
}

var cgnatPrefix = netip.MustParsePrefix("100.64.0.0/10")

// ValidateWebhookURL enforces HTTPS and rejects internal/loopback hosts to prevent SSRF.
func ValidateWebhookURL(raw string) (string, error) {
	trimmed := strings.TrimSpace(raw)
	parsed, err := url.Parse(trimmed)
	if err != nil {
		return "", errors.New("invalid webhook URL")
	}
	if parsed.Scheme != "https" {
		return "", errors.New("webhook URL must use https://")
	}
	if parsed.User != nil {
		return "", errors.New("webhook URL must not contain embedded credentials")
	}
	host := strings.ToLower(parsed.Hostname())
	if host == "" {
		return "", errors.New("webhook URL must include a hostname")
	}
	if host == "localhost" || strings.HasSuffix(host, ".localhost") ||
		strings.HasSuffix(host, ".local") || strings.HasSuffix(host, ".internal") {
		return "", errors.New("webhook URL cannot target local or internal hosts")
	}
	if addr, err := netip.ParseAddr(host); err == nil {
		if isBlockedWebhookAddr(addr) {
			return "", errors.New("webhook URL cannot target private, loopback, or link-local IPs")
		}
		return parsed.String(), nil
	}
	// Not a canonical IP, so it must be a domain name. This rejects numeric
	// shorthands such as 2130706433, 127.1 or 0x7f.1 that resolvers map to IPs.
	labels := strings.Split(host, ".")
	tld := labels[len(labels)-1]
	if len(labels) < 2 || strings.Trim(tld, "0123456789") == "" || strings.HasPrefix(tld, "0x") {
		return "", errors.New("webhook URL must use a public domain name or IP address")
	}
	return parsed.String(), nil
}

func isBlockedWebhookAddr(addr netip.Addr) bool {
	addr = addr.Unmap()
	return addr.IsLoopback() ||
		addr.IsPrivate() ||
		addr.IsLinkLocalUnicast() ||
		addr.IsLinkLocalMulticast() ||
		addr.IsMulticast() ||
		addr.IsUnspecified() ||
		cgnatPrefix.Contains(addr)
}

var ssrfSafeDialer = &net.Dialer{
	Timeout:   4 * time.Second,
	KeepAlive: 15 * time.Second,
}

var webhookHTTPClient = &http.Client{
	Timeout: 5 * time.Second,
	CheckRedirect: func(*http.Request, []*http.Request) error {
		return http.ErrUseLastResponse
	},
	Transport: &http.Transport{
		DialContext: func(ctx context.Context, network, addr string) (net.Conn, error) {
			host, port, err := net.SplitHostPort(addr)
			if err != nil {
				return nil, err
			}
			ips, err := net.DefaultResolver.LookupNetIP(ctx, "ip", host)
			if err != nil || len(ips) == 0 {
				return nil, fmt.Errorf("resolve webhook host: %w", err)
			}
			for _, ip := range ips {
				if isBlockedWebhookAddr(ip) {
					return nil, errors.New("blocked outbound connection to private or loopback IP")
				}
			}
			return ssrfSafeDialer.DialContext(ctx, network, net.JoinHostPort(ips[0].String(), port))
		},
	},
}

// SignWebhookPayload returns a timestamped HMAC-SHA256 header value: "t=<ts>,v1=<hex>".
func SignWebhookPayload(secret string, timestamp int64, body []byte) string {
	mac := hmac.New(sha256.New, []byte(secret))
	fmt.Fprintf(mac, "%d.", timestamp)
	mac.Write(body)
	return fmt.Sprintf("t=%d,v1=%s", timestamp, hex.EncodeToString(mac.Sum(nil)))
}

type CreatedWebhook struct {
	Webhook   models.ProjectWebhook
	RawSecret string
}

func CreateProjectWebhook(
	ctx context.Context,
	project *models.Project,
	name string,
	rawURL string,
	events []string,
) (CreatedWebhook, error) {
	cleanURL, err := ValidateWebhookURL(rawURL)
	if err != nil {
		return CreatedWebhook{}, err
	}

	filtered := make([]string, 0, len(events))
	for _, ev := range events {
		if slices.Contains(AllowedWebhookEvents, ev) && !slices.Contains(filtered, ev) {
			filtered = append(filtered, ev)
		}
	}
	if len(filtered) == 0 {
		filtered = append([]string(nil), AllowedWebhookEvents...)
	}

	buf := make([]byte, 24)
	if _, err := rand.Read(buf); err != nil {
		return CreatedWebhook{}, fmt.Errorf("generate webhook secret: %w", err)
	}
	rawSecret := "whsec_" + hex.EncodeToString(buf)
	prefix := rawSecret[:14]

	encrypted, err := crypt.EncryptString(ctx, rawSecret)
	if err != nil {
		return CreatedWebhook{}, fmt.Errorf("encrypt webhook secret: %w", err)
	}

	wh := models.ProjectWebhook{
		ProjectID:       project.ID,
		Name:            strings.TrimSpace(name),
		URL:             cleanURL,
		SecretEncrypted: encrypted,
		SecretPrefix:    prefix,
		EventsJSON:      db.JSON[[]string]{V: filtered},
		Enabled:         true,
	}
	if err := model.Create(ctx, &wh); err != nil {
		return CreatedWebhook{}, fmt.Errorf("create project webhook: %w", err)
	}

	return CreatedWebhook{Webhook: wh, RawSecret: rawSecret}, nil
}

func FindOwnedWebhook(ctx context.Context, user *models.User, webhookID int64) (models.ProjectWebhook, models.Project, error) {
	wh, err := model.Find[models.ProjectWebhook](ctx, webhookID)
	if err != nil {
		return models.ProjectWebhook{}, models.Project{}, notFoundError{}
	}
	project, err := FindOwnedProject(ctx, user, wh.ProjectID)
	if err != nil {
		return models.ProjectWebhook{}, models.Project{}, notFoundError{}
	}
	return wh, project, nil
}

type DeliverWebhookJob struct {
	WebhookID int64          `json:"webhook_id"`
	Event     string         `json:"event"`
	Payload   map[string]any `json:"payload"`
}

func (j DeliverWebhookJob) Handle(ctx context.Context) error {
	wh, err := model.Find[models.ProjectWebhook](ctx, j.WebhookID)
	if err != nil || !wh.Enabled {
		return nil
	}

	if _, err := ValidateWebhookURL(wh.URL); err != nil {
		return nil
	}

	secret, err := crypt.DecryptString(ctx, wh.SecretEncrypted)
	if err != nil {
		return fmt.Errorf("decrypt webhook secret: %w", err)
	}

	ts := date.Now(ctx).Unix()
	body, err := json.Marshal(map[string]any{
		"event":     j.Event,
		"timestamp": ts,
		"data":      j.Payload,
	})
	if err != nil {
		return err
	}

	req, err := http.NewRequestWithContext(ctx, http.MethodPost, wh.URL, bytes.NewReader(body))
	if err != nil {
		return err
	}
	req.Header.Set("Content-Type", "application/json")
	req.Header.Set("User-Agent", "FlagForge-Webhook/1.0")
	req.Header.Set("X-FlagForge-Event", j.Event)
	req.Header.Set("X-FlagForge-Timestamp", fmt.Sprintf("%d", ts))
	req.Header.Set("X-FlagForge-Signature", SignWebhookPayload(secret, ts, body))

	resp, err := webhookHTTPClient.Do(req)
	now := date.Now(ctx)
	if err != nil {
		status := 0
		_ = model.Update(ctx, &wh, db.Values{
			"last_status_code":  status,
			"last_delivered_at": now,
		})
		return err
	}
	defer resp.Body.Close()
	_, _ = io.Copy(io.Discard, io.LimitReader(resp.Body, 4096))

	status := resp.StatusCode
	_ = model.Update(ctx, &wh, db.Values{
		"last_status_code":  status,
		"last_delivered_at": now,
	})

	if status >= 500 {
		return fmt.Errorf("webhook endpoint returned HTTP %d", status)
	}
	return nil
}

func DispatchProjectWebhooks(ctx context.Context, projectID int64, eventName string, payload map[string]any) {
	hooks, err := model.Query[models.ProjectWebhook]().
		WhereEq("project_id", projectID).
		WhereEq("enabled", true).
		Get(ctx)
	if err != nil || len(hooks) == 0 {
		return
	}

	for _, wh := range hooks {
		if len(wh.EventsJSON.V) > 0 && !slices.Contains(wh.EventsJSON.V, eventName) {
			continue
		}
		_, _ = queue.Dispatch(ctx, DeliverWebhookJob{
			WebhookID: wh.ID,
			Event:     eventName,
			Payload:   payload,
		})
	}
}
