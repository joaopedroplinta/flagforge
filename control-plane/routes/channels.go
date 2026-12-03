package routes

import (
	"go.laravel.com/routing"
)

func Channels(_ *routing.Channels) {
	// Deny-by-default: no unauthenticated starter broadcast channels are registered.
}
