package feature_test

import (
	"testing"

	"app/tests"
)

func TestTheAPIDoesNotDiscloseFrameworkVersion(t *testing.T) {
	client := tests.New(t)

	client.GetJSON("/api/version").AssertNotFound()
	client.Get("/up").AssertOK()
}
