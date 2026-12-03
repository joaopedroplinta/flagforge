package routes

import (
	"go.laravel.com/config"
	"go.laravel.com/routing"
)

func API(_ *routing.Router, _ *config.Config) {
	// No unauthenticated version or diagnostic API endpoints exposed.
}
