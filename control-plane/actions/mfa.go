package actions

import (
	"context"
	"crypto/hmac"
	"crypto/rand"
	"crypto/sha1"
	"crypto/subtle"
	"encoding/base32"
	"encoding/binary"
	"encoding/hex"
	"errors"
	"fmt"
	"net/url"
	"strings"
	"time"

	"go.laravel.com/crypt"
	"go.laravel.com/date"
	"go.laravel.com/db"
	"go.laravel.com/model"

	"app/models"
)

const totpPeriodSeconds = 30

func GenerateTOTPSecret() (string, error) {
	buf := make([]byte, 20)
	if _, err := rand.Read(buf); err != nil {
		return "", fmt.Errorf("generate totp secret: %w", err)
	}
	return base32.StdEncoding.WithPadding(base32.NoPadding).EncodeToString(buf), nil
}

// GenerateTOTPCode computes a 6-digit RFC 6238 TOTP code (HMAC-SHA1, 30s period).
func GenerateTOTPCode(secretBase32 string, at time.Time) (string, error) {
	clean := strings.ToUpper(strings.ReplaceAll(strings.TrimSpace(secretBase32), " ", ""))
	key, err := base32.StdEncoding.WithPadding(base32.NoPadding).DecodeString(clean)
	if err != nil {
		return "", fmt.Errorf("decode totp secret: %w", err)
	}

	counter := uint64(at.Unix() / totpPeriodSeconds)
	var msg [8]byte
	binary.BigEndian.PutUint64(msg[:], counter)

	mac := hmac.New(sha1.New, key)
	mac.Write(msg[:])
	sum := mac.Sum(nil)

	offset := sum[len(sum)-1] & 0x0f
	codeInt := (uint32(sum[offset]&0x7f) << 24) |
		(uint32(sum[offset+1]) << 16) |
		(uint32(sum[offset+2]) << 8) |
		uint32(sum[offset+3])

	return fmt.Sprintf("%06d", codeInt%1_000_000), nil
}

// VerifyTOTPCode accepts the current 30s window and +/-1 adjacent step for clock skew.
func VerifyTOTPCode(secretBase32, candidate string, now time.Time) bool {
	trimmed := strings.TrimSpace(candidate)
	if len(trimmed) != 6 {
		return false
	}

	for _, delta := range []time.Duration{-totpPeriodSeconds * time.Second, 0, totpPeriodSeconds * time.Second} {
		expected, err := GenerateTOTPCode(secretBase32, now.Add(delta))
		if err != nil {
			continue
		}
		if subtle.ConstantTimeCompare([]byte(expected), []byte(trimmed)) == 1 {
			return true
		}
	}
	return false
}

func BuildOtpAuthURI(email, secretBase32 string) string {
	label := url.PathEscape("FlagForge:" + email)
	return fmt.Sprintf(
		"otpauth://totp/%s?secret=%s&issuer=FlagForge&algorithm=SHA1&digits=6&period=30",
		label,
		url.QueryEscape(secretBase32),
	)
}

func generateRecoveryCodes(count int) ([]string, []string, error) {
	plain := make([]string, 0, count)
	hashed := make([]string, 0, count)
	for range count {
		buf := make([]byte, 5)
		if _, err := rand.Read(buf); err != nil {
			return nil, nil, err
		}
		raw := strings.ToUpper(hex.EncodeToString(buf))
		formatted := raw[:5] + "-" + raw[5:]
		plain = append(plain, formatted)
		hashed = append(hashed, HashAPIKey(formatted))
	}
	return plain, hashed, nil
}

func IsMFAEnabled(ctx context.Context, userID int64) bool {
	rec, err := model.Query[models.UserMFA]().
		WhereEq("user_id", userID).
		WhereEq("enabled", true).
		First(ctx)
	return err == nil && rec.Enabled
}

type MFASetupResult struct {
	Secret     string
	OtpAuthURI string
}

func BeginMFASetup(ctx context.Context, user *models.User) (MFASetupResult, error) {
	secret, err := GenerateTOTPSecret()
	if err != nil {
		return MFASetupResult{}, err
	}

	encrypted, err := crypt.EncryptString(ctx, secret)
	if err != nil {
		return MFASetupResult{}, fmt.Errorf("encrypt totp secret: %w", err)
	}

	existing, err := model.Query[models.UserMFA]().
		WhereEq("user_id", user.ID).
		First(ctx)
	if err == nil {
		if err := model.Update(ctx, &existing, db.Values{
			"secret_encrypted":    encrypted,
			"recovery_codes_json": db.JSON[[]string]{V: []string{}},
			"enabled":             false,
			"confirmed_at":        nil,
		}); err != nil {
			return MFASetupResult{}, err
		}
	} else if db.IsNotFound(err) {
		rec := models.UserMFA{
			UserID:            user.ID,
			SecretEncrypted:   encrypted,
			RecoveryCodesJSON: db.JSON[[]string]{V: []string{}},
			Enabled:           false,
		}
		if err := model.Create(ctx, &rec); err != nil {
			return MFASetupResult{}, err
		}
	} else {
		return MFASetupResult{}, err
	}

	return MFASetupResult{
		Secret:     secret,
		OtpAuthURI: BuildOtpAuthURI(user.Email, secret),
	}, nil
}

func ConfirmMFASetup(ctx context.Context, user *models.User, code string) ([]string, error) {
	rec, err := model.Query[models.UserMFA]().
		WhereEq("user_id", user.ID).
		First(ctx)
	if err != nil {
		return nil, errors.New("start MFA setup first")
	}

	secret, err := crypt.DecryptString(ctx, rec.SecretEncrypted)
	if err != nil {
		return nil, fmt.Errorf("decrypt totp secret: %w", err)
	}

	if !VerifyTOTPCode(secret, code, date.Now(ctx)) {
		return nil, errors.New("invalid 6-digit authentication code")
	}

	plainCodes, hashedCodes, err := generateRecoveryCodes(8)
	if err != nil {
		return nil, err
	}

	now := date.Now(ctx)
	if err := model.Update(ctx, &rec, db.Values{
		"enabled":             true,
		"confirmed_at":        now,
		"recovery_codes_json": db.JSON[[]string]{V: hashedCodes},
	}); err != nil {
		return nil, err
	}

	return plainCodes, nil
}

func DisableMFA(ctx context.Context, user *models.User) error {
	rec, err := model.Query[models.UserMFA]().
		WhereEq("user_id", user.ID).
		First(ctx)
	if err != nil {
		if db.IsNotFound(err) {
			return nil
		}
		return err
	}
	return model.Delete(ctx, &rec)
}

func VerifyMFAChallenge(ctx context.Context, userID int64, rawCode string) (bool, error) {
	rec, err := model.Query[models.UserMFA]().
		WhereEq("user_id", userID).
		WhereEq("enabled", true).
		First(ctx)
	if err != nil {
		return false, err
	}

	secret, err := crypt.DecryptString(ctx, rec.SecretEncrypted)
	if err != nil {
		return false, err
	}

	if VerifyTOTPCode(secret, rawCode, date.Now(ctx)) {
		return true, nil
	}

	// Fallback: check one-time recovery codes (stored as SHA-256 hashes).
	normalized := strings.ToUpper(strings.TrimSpace(rawCode))
	candidateHash := HashAPIKey(normalized)
	remaining := make([]string, 0, len(rec.RecoveryCodesJSON.V))
	matched := false

	for _, stored := range rec.RecoveryCodesJSON.V {
		if !matched && subtle.ConstantTimeCompare([]byte(stored), []byte(candidateHash)) == 1 {
			matched = true
			continue
		}
		remaining = append(remaining, stored)
	}

	if matched {
		if err := model.Update(ctx, &rec, db.Values{
			"recovery_codes_json": db.JSON[[]string]{V: remaining},
		}); err != nil {
			return false, err
		}
		return true, nil
	}

	return false, nil
}
