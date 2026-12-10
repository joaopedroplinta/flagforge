package seeders

import (
	"context"
	"crypto/rand"
	"encoding/hex"
	"errors"
	"fmt"
	"os"
	"path/filepath"
	"sort"
	"strings"

	laravel "go.laravel.com"
	"go.laravel.com/config"
	"go.laravel.com/db"
	"go.laravel.com/hash"
	"go.laravel.com/model"

	"app/actions"
	"app/models"
)

var All = []laravel.Seeder{
	{Name: "database", Run: database},
}

func database(ctx context.Context) error {
	if config.From(ctx).App.Env == "production" {
		return errors.New("refusing to seed demo workspace in production")
	}

	email := os.Getenv("DEMO_USER_EMAIL")
	if email == "" {
		email = "demo@flagforge.dev"
	}

	existing, err := model.Query[models.User]().WhereEq("email", email).First(ctx)
	if err == nil {
		fmt.Printf("Seed skipped: user %s already exists (id=%d).\n", existing.Email, existing.ID)
		return nil
	}
	if !db.IsNotFound(err) {
		return err
	}

	rawPass := os.Getenv("DEMO_USER_PASSWORD")
	if rawPass == "" {
		buf := make([]byte, 12)
		if _, err := rand.Read(buf); err != nil {
			return err
		}
		rawPass = hex.EncodeToString(buf)
	}

	hashed, err := hash.Make(ctx, rawPass)
	if err != nil {
		return err
	}

	user := models.User{
		Name:     "FlagForge Operator",
		Email:    email,
		Password: hashed,
	}
	if err := model.Create(ctx, &user); err != nil {
		return err
	}

	created, err := actions.SeedStarterWorkspace(ctx, &user, "acme-saas", "pt-BR")
	if err != nil {
		return err
	}

	// Write raw demo secrets to a gitignored 0600 file rather than stdout logs.
	credDir := filepath.Join("storage", "app")
	if err := os.MkdirAll(credDir, 0o700); err != nil {
		return fmt.Errorf("create local credential directory: %w", err)
	}
	credPath := filepath.Join(credDir, "demo-credentials.txt")

	envKeys := make([]string, 0, len(created.RawAPIKeys))
	for envKey := range created.RawAPIKeys {
		envKeys = append(envKeys, envKey)
	}
	sort.Strings(envKeys)

	var fileBuf strings.Builder
	fmt.Fprintf(&fileBuf, "Operator Email: %s\n", user.Email)
	fmt.Fprintf(&fileBuf, "Operator Password: %s\n", rawPass)
	fmt.Fprintf(&fileBuf, "Project: %s (%s)\n", created.Project.Name, created.Project.Slug)
	for _, envKey := range envKeys {
		fmt.Fprintf(&fileBuf, "API Key [%s]: %s\n", envKey, created.RawAPIKeys[envKey])
	}

	if err := os.WriteFile(credPath, []byte(fileBuf.String()), 0o600); err != nil {
		return fmt.Errorf("write local demo credentials file: %w", err)
	}

	fmt.Println("=== FlagForge Demo Workspace Seeded ===")
	fmt.Printf("Operator Email: %s\n", user.Email)
	fmt.Printf("Project:        %s (%s)\n", created.Project.Name, created.Project.Slug)
	for _, envKey := range envKeys {
		rawKey := created.RawAPIKeys[envKey]
		prefix := rawKey
		if len(prefix) > 14 {
			prefix = prefix[:14]
		}
		fmt.Printf("API Key [%s]:   %s... (redacted)\n", envKey, prefix)
	}
	fmt.Printf("Local credentials written with mode 0600 to %s\n", credPath)

	return nil
}
