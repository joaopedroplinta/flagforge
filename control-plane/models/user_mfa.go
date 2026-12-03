package models

import (
	"time"

	"go.laravel.com/db"
)

type UserMFA struct {
	ID                int64             `json:"id" db:",primary"`
	UserID            int64             `json:"user_id"`
	SecretEncrypted   string            `json:"-"`
	RecoveryCodesJSON db.JSON[[]string] `json:"-"`
	Enabled           bool              `json:"enabled"`
	ConfirmedAt       *time.Time        `json:"confirmed_at"`
	CreatedAt         time.Time         `json:"created_at"`
	UpdatedAt         time.Time         `json:"updated_at"`
}

func (UserMFA) TableName() string {
	return "user_mfa"
}
