package actions

import (
	"context"
	"encoding/json"
	"fmt"

	"go.laravel.com/date"
	"go.laravel.com/db"
	"go.laravel.com/model"

	"app/models"
)

func RecordAuditLog(
	ctx context.Context,
	projectID int64,
	envID *int64,
	userID *int64,
	action string,
	targetType string,
	targetID int64,
	summary string,
	before any,
	after any,
) error {
	log := models.AuditLog{
		ProjectID:     projectID,
		EnvironmentID: envID,
		UserID:        userID,
		Action:        action,
		TargetType:    targetType,
		TargetID:      targetID,
		Summary:       summary,
		BeforeJSON:    toJSONMap(before),
		AfterJSON:     toJSONMap(after),
		CreatedAt:     date.Now(ctx),
	}

	if err := model.Create(ctx, &log); err != nil {
		return fmt.Errorf("create audit log: %w", err)
	}

	return nil
}

func toJSONMap(value any) *db.JSON[map[string]any] {
	if value == nil {
		return nil
	}

	raw, err := json.Marshal(value)
	if err != nil {
		return nil
	}

	var decoded map[string]any
	if err := json.Unmarshal(raw, &decoded); err != nil {
		return nil
	}

	wrapped := db.JSON[map[string]any]{V: decoded}
	return &wrapped
}
