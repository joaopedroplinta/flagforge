#!/bin/sh
set -eu

# Run the async RecordTelemetry queue worker alongside the Axum HTTP server
# inside the same Fly Machine for low-cost deployments.
if [ "${ENABLE_EMBEDDED_WORKER:-true}" = "true" ]; then
    ./eval-engine queue:work &
fi

exec ./eval-engine serve --host 0.0.0.0 --port "${SERVER_PORT:-8001}"
