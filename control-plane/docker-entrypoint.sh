#!/bin/sh
set -eu

# One-off commands (Fly release_command, `fly machine run ... <cmd>`) run as given.
if [ "$#" -gt 0 ]; then
    exec "$@"
fi

# Run queue/workflow worker alongside the HTTP server in a single Fly Machine
# to keep low-cost deployments self-contained.
if [ "${ENABLE_EMBEDDED_WORKER:-true}" = "true" ]; then
    ./flagforge-control-plane queue:work --sleep=2 &
fi

exec ./flagforge-control-plane serve --host 0.0.0.0 --port "${PORT:-8000}"
