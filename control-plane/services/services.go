package services

import (
	"context"
	"encoding/json"
	"fmt"
	"net/url"
	"strings"
	"sync"
	"time"

	laravel "go.laravel.com"
	"go.laravel.com/config"
	"go.laravel.com/redis"
)

const (
	SnapshotKeyPrefix     = "flagforge:env:hash:"
	SnapshotInvalidateCh  = "flagforge:snapshots:invalidated"
	DefaultSnapshotTTL    = 24 * time.Hour
)

type SnapshotPublisher interface {
	Publish(ctx context.Context, apiKeyHash string, payload []byte) error
	Invalidate(ctx context.Context, apiKeyHash string) error
}

type RedisSnapshotPublisher struct{}

func (RedisSnapshotPublisher) Publish(ctx context.Context, apiKeyHash string, payload []byte) error {
	client := redis.Default(ctx)
	key := SnapshotKeyPrefix + apiKeyHash

	if err := client.Set(ctx, key, payload, DefaultSnapshotTTL).Err(); err != nil {
		return fmt.Errorf("store environment snapshot in redis: %w", err)
	}

	msg, err := json.Marshal(map[string]string{"action": "updated", "hash": apiKeyHash})
	if err != nil {
		return fmt.Errorf("marshal snapshot notification: %w", err)
	}

	_ = client.Publish(ctx, SnapshotInvalidateCh, msg).Err()

	return nil
}

func (RedisSnapshotPublisher) Invalidate(ctx context.Context, apiKeyHash string) error {
	if apiKeyHash == "" {
		return nil
	}

	client := redis.Default(ctx)
	key := SnapshotKeyPrefix + apiKeyHash

	if err := client.Del(ctx, key).Err(); err != nil {
		return fmt.Errorf("delete environment snapshot from redis: %w", err)
	}

	msg, err := json.Marshal(map[string]string{"action": "invalidated", "hash": apiKeyHash})
	if err == nil {
		_ = client.Publish(ctx, SnapshotInvalidateCh, msg).Err()
	}

	return nil
}

type MemorySnapshotPublisher struct {
	mu          sync.Mutex
	Snapshots   map[string][]byte
	Invalidated []string
}

func NewMemorySnapshotPublisher() *MemorySnapshotPublisher {
	return &MemorySnapshotPublisher{
		Snapshots: make(map[string][]byte),
	}
}

func (m *MemorySnapshotPublisher) Publish(_ context.Context, apiKeyHash string, payload []byte) error {
	m.mu.Lock()
	defer m.mu.Unlock()

	copied := make([]byte, len(payload))
	copy(copied, payload)
	m.Snapshots[apiKeyHash] = copied

	return nil
}

func (m *MemorySnapshotPublisher) Invalidate(_ context.Context, apiKeyHash string) error {
	m.mu.Lock()
	defer m.mu.Unlock()

	delete(m.Snapshots, apiKeyHash)
	m.Invalidated = append(m.Invalidated, apiKeyHash)

	return nil
}

type Services struct {
	Snapshots     SnapshotPublisher
	EvalEngineURL string
}

func New(env *config.Env, app *laravel.App) Services {
	var publisher SnapshotPublisher = RedisSnapshotPublisher{}
	if env.String("APP_ENV", "local") == "testing" {
		publisher = NewMemorySnapshotPublisher()
	}

	engineURL := sanitizeEngineURL(env.String("EVAL_ENGINE_URL", "http://127.0.0.1:8001"))

	return Services{
		Snapshots:     publisher,
		EvalEngineURL: engineURL,
	}
}

func From(ctx context.Context) *Services {
	return laravel.ServicesOf[*Services](ctx)
}

func sanitizeEngineURL(raw string) string {
	trimmed := strings.TrimRight(strings.TrimSpace(raw), "/")
	parsed, err := url.Parse(trimmed)
	if err != nil || (parsed.Scheme != "http" && parsed.Scheme != "https") || parsed.Host == "" {
		return "http://127.0.0.1:8001"
	}

	return parsed.Scheme + "://" + parsed.Host
}
