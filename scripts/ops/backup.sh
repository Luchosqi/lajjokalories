#!/usr/bin/env bash
set -euo pipefail
umask 077
cd "$(dirname "$(realpath "$0")")/../.."
dir=${BACKUP_DIR:-/var/backups/lajjokalories}
mkdir -p "$dir"/{diario,semanal}
name=lajjokalories-$(date -u +%Y%m%dT%H%M%S%NZ).dump.age
tmp=$(mktemp "$dir/.partial.XXXXXXXX")
trap 'rm -f "$tmp"' EXIT
docker compose exec -T db pg_dump -U postgres -d lk -Fc --no-owner --no-acl |
  age -R respaldo.age.pub > "$tmp"
mv "$tmp" "$dir/diario/$name"
(cd "$dir/diario" && sha256sum "$name" > "$name.sha256")
if [[ $(date +%u) == 7 ]]; then
  cp "$dir/diario/$name"{,.sha256} "$dir/semanal/"
fi
for period in diario semanal; do
  days=14
  if [[ $period == semanal ]]; then days=56; fi
  find "$dir/$period" -type f -name 'lajjokalories-*.dump.age*' -mtime +$((days-1)) -delete
done
date +%s > "$dir/ULTIMO_OK"
echo "Respaldo cifrado listo $name"
