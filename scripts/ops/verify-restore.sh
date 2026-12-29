#!/usr/bin/env bash
# Solo prueba local. La identidad age nunca se monta en Docker.
set -euo pipefail
file=$(realpath "${1:?archivo.dump.age}")
identity=${2:?identidad age local}
(cd "$(dirname "$file")" && sha256sum -c "$(basename "$file").sha256")
id=$(docker run --rm -d --network none -e POSTGRES_PASSWORD="$(openssl rand -hex 32)" postgres:16-alpine)
trap 'docker rm -f "$id" >/dev/null' EXIT
for i in {1..60}; do
  if docker exec "$id" pg_isready -h 127.0.0.1 -U postgres >/dev/null; then break; fi
  sleep 1
done
age -d -i "$identity" "$file" |
  docker exec -i "$id" pg_restore -U postgres -d postgres --single-transaction --no-owner --no-acl
docker exec "$id" psql -X -U postgres -v ON_ERROR_STOP=1 -c '
  SELECT count(*) AS migraciones FROM ops.history;
  SELECT count(*) AS invitaciones FROM identity_invitation;
  SELECT count(*) AS usuarios FROM "user";
  SELECT count(*) AS comidas FROM diary_meals;'
