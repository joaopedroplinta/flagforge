package actions

import (
	"crypto/rand"
	"crypto/sha256"
	"encoding/hex"
	"fmt"
)

type GeneratedAPIKey struct {
	Raw    string
	Prefix string
	Hash   string
}

func GenerateAPIKey(envKey string) (GeneratedAPIKey, error) {
	buf := make([]byte, 32)
	if _, err := rand.Read(buf); err != nil {
		return GeneratedAPIKey{}, fmt.Errorf("generate random api key bytes: %w", err)
	}

	token := hex.EncodeToString(buf)
	raw := fmt.Sprintf("ff_%s_%s", envKey, token)
	prefix := raw
	if len(prefix) > 18 {
		prefix = prefix[:18]
	}

	return GeneratedAPIKey{
		Raw:    raw,
		Prefix: prefix,
		Hash:   HashAPIKey(raw),
	}, nil
}

func HashAPIKey(raw string) string {
	sum := sha256.Sum256([]byte(raw))
	return hex.EncodeToString(sum[:])
}
