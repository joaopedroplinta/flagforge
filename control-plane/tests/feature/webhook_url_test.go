package feature

import (
	"testing"

	"app/actions"
)

func TestValidateWebhookURLBlocksInternalTargets(t *testing.T) {
	blocked := []string{
		"http://example.com/hook",
		"https://127.0.0.1/hook",
		"https://10.0.0.5/hook",
		"https://169.254.169.254/latest",
		"https://[::1]/hook",
		"https://100.64.0.1/hook",
		"https://localhost/hook",
		"https://api.internal/hook",
		"https://user:pass@example.com/hook",
		"https://2130706433/hook",
		"https://127.1/hook",
		"https://0x7f.1/hook",
		"https://intranet/hook",
	}
	for _, raw := range blocked {
		if _, err := actions.ValidateWebhookURL(raw); err == nil {
			t.Errorf("expected %q to be rejected", raw)
		}
	}

	for _, raw := range []string{"https://hooks.example.com/flagforge", "https://8.8.8.8/hook"} {
		if _, err := actions.ValidateWebhookURL(raw); err != nil {
			t.Errorf("expected %q to be accepted, got %v", raw, err)
		}
	}
}
