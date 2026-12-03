#!/bin/sh
set -eu

# Provisions a dedicated least-privilege runtime PostgreSQL role separate from
# the migration owner role whenever POSTGRES_RUNTIME_PASSWORD is provided.
RUNTIME_USER="${POSTGRES_RUNTIME_USER:-flagforge_app}"
RUNTIME_PASSWORD="${POSTGRES_RUNTIME_PASSWORD:-}"

if [ -z "$RUNTIME_PASSWORD" ]; then
    echo "init-roles: POSTGRES_RUNTIME_PASSWORD not set; skipping runtime role creation."
    exit 0
fi

psql -v ON_ERROR_STOP=1 --username "$POSTGRES_USER" --dbname "$POSTGRES_DB" \
    --set=runtime_user="$RUNTIME_USER" \
    --set=runtime_pass="$RUNTIME_PASSWORD" \
    --set=target_db="$POSTGRES_DB" <<'EOSQL'
SELECT format(
    'CREATE ROLE %I LOGIN PASSWORD %L NOSUPERUSER NOCREATEDB NOCREATEROLE NOINHERIT',
    :'runtime_user',
    :'runtime_pass'
)
WHERE NOT EXISTS (SELECT 1 FROM pg_roles WHERE rolname = :'runtime_user')
\gexec

SELECT format('GRANT CONNECT ON DATABASE %I TO %I', :'target_db', :'runtime_user') \gexec
SELECT format('GRANT USAGE ON SCHEMA public TO %I', :'runtime_user') \gexec
SELECT format('GRANT SELECT, INSERT, UPDATE, DELETE ON ALL TABLES IN SCHEMA public TO %I', :'runtime_user') \gexec
SELECT format('GRANT USAGE, SELECT ON ALL SEQUENCES IN SCHEMA public TO %I', :'runtime_user') \gexec
SELECT format('ALTER DEFAULT PRIVILEGES IN SCHEMA public GRANT SELECT, INSERT, UPDATE, DELETE ON TABLES TO %I', :'runtime_user') \gexec
SELECT format('ALTER DEFAULT PRIVILEGES IN SCHEMA public GRANT USAGE, SELECT ON SEQUENCES TO %I', :'runtime_user') \gexec
EOSQL
