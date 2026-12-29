#!/usr/bin/env bash
set -euo pipefail
cd "$(dirname "$0")/../.."
tmp=$(mktemp -d)
project=lk-test-$(openssl rand -hex 6)
export COMPOSE_PROJECT_NAME=$project PROXY_NETWORK=$project-proxy BACKUP_DIR=$tmp/backups
export POSTGRES_PASSWORD=$(openssl rand -hex 32)
export APP_PASSWORD=$(openssl rand -hex 32)
export BETTER_AUTH_SECRET=$(openssl rand -hex 32)
export BETTER_AUTH_URL=https://example.invalid OPENROUTER_API_KEY=
unset COMPOSE_FILE COMPOSE_ENV_FILES
cp -r compose.yaml scripts migrations "$tmp/"
docker build -t "$project-app:local" .
docker run --rm --network none -v "$PWD/deploy/lajjokalories.caddy:/tmp/Caddyfile:ro" caddy:2 caddy validate --config /tmp/Caddyfile
sed -e '1c example.invalid {\n  tls internal' -e "s/lajjokalories-app/$project-app/" deploy/lajjokalories.caddy > "$tmp/Caddyfile"
cd "$tmp"
docker network create --internal "$PROXY_NETWORK" >/dev/null
cleanup() {
  if [[ -n ${proxy:-} ]]; then docker rm -f "$proxy"; fi
  docker compose down -v
  docker network rm "$PROXY_NETWORK"
  docker image rm "$project-app:local"
  rm -rf "$tmp"
}
trap cleanup EXIT
docker compose config -q
docker compose up -d --no-build --pull never --wait --wait-timeout 90 || { docker compose logs migrate app; exit 1; }
docker compose ps
proxy=$(docker run -d --rm --network "$PROXY_NETWORK" --network-alias example.invalid \
  -v "$tmp/Caddyfile:/etc/caddy/Caddyfile:ro" caddy:2)
for i in {1..20}; do
  if docker cp "$proxy:/data/caddy/pki/authorities/local/root.crt" "$tmp/root.crt" 2>/dev/null; then break; fi
  sleep 1
done
docker run --rm --network "$PROXY_NETWORK" -v "$tmp/root.crt:/tmp/root.crt:ro" \
  -e NODE_EXTRA_CA_CERTS=/tmp/root.crt "$project-app:local" node -e '
  (async () => {
    const url = "https://example.invalid/api/auth/";
    for (const ip of ["192.0.2.1","192.0.2.2"]) {
      const r = await fetch(url + "get-session", {headers: {"X-Real-IP": ip}});
      if (!r.ok) throw Error("GET " + r.status);
    }
    const r = await fetch(url + "sign-up/email", {
      method: "POST", headers: {Origin: "https://example.invalid", "Content-Type": "application/json"},
      body: JSON.stringify({name: "a".repeat(40000)})
    });
    if (r.status !== 413) throw Error("Límite HTTP " + r.status);
    console.log("HTTPS local y límite 413 OK");
  })()'
db() { docker compose exec -T db psql -X -U postgres -d lk -v ON_ERROR_STOP=1 -Atc "$1"; }
[[ $(db 'SELECT count(*) FROM identity_limit WHERE hits=2') == 1 ]]
docker compose exec -T app node -e '
  if (!process.getuid() || process.env.POSTGRES_PASSWORD) process.exit(1);
  fetch("http://127.0.0.1:3000/app-192.png").then(r=>process.exit(r.ok?0:1))'
docker compose exec -T app node invite.cjs sample@example.invalid | grep -Eq '^[a-zA-Z0-9_-]{43}$'
[[ $(db "SELECT count(*) FROM identity_invitation") == 1 ]]
[[ $(db "SELECT has_schema_privilege('lk_app','public','CREATE') OR has_schema_privilege('lk_app','ops','USAGE') OR (SELECT rolsuper FROM pg_roles WHERE rolname='lk_app')") == f ]]
echo 'CREATE TABLE smoke(id int);' > migrations/999-smoke.sql
docker compose run --rm --no-deps migrate
docker compose run --rm --no-deps migrate
[[ $(db 'SELECT count(*) FROM ops.history') == $(ls migrations/*.sql | wc -l) ]]
db 'SET ROLE lk_app; INSERT INTO smoke VALUES (1)'
echo 'BEGIN; CREATE TABLE broken(id int); SELECT 1/0; COMMIT;' > migrations/999-z.sql
if docker compose run --rm --no-deps migrate; then exit 1; fi
[[ $(db "SELECT to_regclass('broken') IS NULL") == t ]]
age-keygen -o "$tmp/test.age" 2>/dev/null
age-keygen -y "$tmp/test.age" > respaldo.age.pub
scripts/ops/backup.sh
scripts/ops/verify-restore.sh "$BACKUP_DIR"/diario/*.age "$tmp/test.age"
