package models

import (
	"time"

	"go.laravel.com/auth"
)

type Project struct {
	ID          int64     `json:"id"`
	UserID      int64     `json:"user_id"`
	Name        string    `json:"name"`
	Slug        string    `json:"slug"`
	Description *string   `json:"description"`
	CreatedAt   time.Time `json:"created_at"`
	UpdatedAt   time.Time `json:"updated_at"`

	User         *User         `json:"user,omitzero" model:"belongs_to"`
	Environments []Environment `json:"environments,omitzero" model:"has_many"`
}

func ManageProject(project *Project) auth.Ability[User] {
	return func(user *User) error {
		return auth.Allow(user != nil && user.ID == project.UserID)
	}
}
