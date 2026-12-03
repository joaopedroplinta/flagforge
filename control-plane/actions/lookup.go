package actions

import (
	"context"
	"net/http"

	"go.laravel.com/db"
	"go.laravel.com/model"

	"app/models"
)

type notFoundError struct {
	message string
}

func (e notFoundError) Error() string   { return e.message }
func (e notFoundError) StatusCode() int { return http.StatusNotFound }

func FindOwnedProject(ctx context.Context, user *models.User, projectID int64) (models.Project, error) {
	project, err := model.Query[models.Project]().
		WhereEq("id", projectID).
		WhereEq("user_id", user.ID).
		First(ctx)
	if db.IsNotFound(err) {
		return models.Project{}, notFoundError{message: "Project not found."}
	}
	return project, err
}

func FindOwnedEnvironment(ctx context.Context, user *models.User, envID int64) (models.Environment, models.Project, error) {
	env, err := model.Query[models.Environment]().
		With("project").
		WhereEq("id", envID).
		First(ctx)
	if db.IsNotFound(err) || (err == nil && (env.Project == nil || env.Project.UserID != user.ID)) {
		return models.Environment{}, models.Project{}, notFoundError{message: "Environment not found."}
	}
	if err != nil {
		return models.Environment{}, models.Project{}, err
	}

	return env, *env.Project, nil
}

func FindOwnedFlag(ctx context.Context, user *models.User, flagID int64) (models.FeatureFlag, models.Environment, models.Project, error) {
	flag, err := model.Query[models.FeatureFlag]().
		WhereEq("id", flagID).
		First(ctx)
	if db.IsNotFound(err) {
		return models.FeatureFlag{}, models.Environment{}, models.Project{}, notFoundError{message: "Feature flag not found."}
	}
	if err != nil {
		return models.FeatureFlag{}, models.Environment{}, models.Project{}, err
	}

	env, project, err := FindOwnedEnvironment(ctx, user, flag.EnvironmentID)
	if err != nil {
		return models.FeatureFlag{}, models.Environment{}, models.Project{}, err
	}

	return flag, env, project, nil
}
