#!/usr/bin/env bash
set -euo pipefail
password=$(openssl rand -hex 24)
container=$(docker run -d --rm -e POSTGRES_PASSWORD="$password" -p 127.0.0.1::5432 postgres:16-alpine)
trap 'docker stop "$container" >/dev/null' EXIT
for attempt in {1..40}; do
  if docker exec "$container" pg_isready -h 127.0.0.1 -U postgres >/dev/null; then break; fi
  sleep 1
done
port=$(docker port "$container" 5432/tcp | cut -d: -f2)
export RECORDS_TEST_DATABASE_URL="postgres://postgres:$password@127.0.0.1:$port/postgres"
export IDENTITY_TEST_DATABASE_URL="$RECORDS_TEST_DATABASE_URL"
export APP_TEST_DATABASE_URL="$RECORDS_TEST_DATABASE_URL"
for migration in migrations/*.sql; do
  docker exec -i "$container" psql -v ON_ERROR_STOP=1 -U postgres < "$migration"
done
NODE_ENV=test npm test
