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
{
  printf 'example.invalid {\n tls internal\n'
  sed "s/lajjokalories-app/$project-app/" deploy/lajjokalories.caddy
  printf 'handle {\n respond "sitio principal" 200\n}\n}\n'
} > "$tmp/Caddyfile"
docker run --rm --network none -v "$tmp/Caddyfile:/tmp/Caddyfile:ro" caddy:2 caddy validate --config /tmp/Caddyfile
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
    const base = "https://example.invalid/lajjokalories/";
    const url = base+"api/auth/";
    for (const path of ["/","/api/auth/get-session","/lajjokalories-otro"]) {
      if(await (await fetch("https://example.invalid"+path)).text()!=="sitio principal")throw Error("Ruta ajena");
    }
    const page = await fetch(base);
    const html = await page.text();
    if (!page.ok || page.url !== base || !html.includes("/lajjokalories/_next/") || !html.includes("/lajjokalories/manifest.webmanifest")) throw Error("Página o recursos incorrectos "+page.status);
    for (const shape of ["avocado","apple","barcode","flame","dumbbell","heart","leaf"]) {
      if(!html.includes(`data-particles="${shape}"`))throw Error("Falta el anclaje de "+shape);
    }
    const products=await (await fetch(base+"catalog/chile.json")).json();
    if(products.length<8000||!html.includes("Probar el buscador"))throw Error("Catálogo público incompleto");
    const manifest=await (await fetch(base+"manifest.webmanifest")).json()
    if(manifest.scope!=="/lajjokalories/"||manifest.start_url!==manifest.scope+"diario")throw Error("Ámbito de instalación incorrecto");
    if(!html.includes("¿Qué comiste")||!html.includes("Ingresar"))throw Error("Portada pública");
    for (const [from,to] of [["presentacion",""],["diario","acceso"]]) {
      const response=await fetch(base+from);
      if(!response.ok||response.url!==base+to)throw Error("Ruta pública incorrecta "+from);
    }
    for(const icon of manifest.icons)if(!icon.src.startsWith(manifest.scope)||!(await fetch(new URL(icon.src,base))).ok)throw Error("Icono incorrecto");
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
  fetch("http://127.0.0.1:3000/lajjokalories/app-192.png").then(r=>process.exit(r.ok?0:1))'
docker compose exec -T app node invite.cjs sample@example.invalid | docker run --rm -i --network "$PROXY_NETWORK" -v "$tmp/root.crt:/tmp/root.crt:ro" -e NODE_EXTRA_CA_CERTS=/tmp/root.crt "$project-app:local" node -e '
  (async()=>{
    const base="https://example.invalid/lajjokalories/api/";
    const email="sample@example.invalid",password=crypto.randomUUID();
    const invitation=require("fs").readFileSync(0,"utf8").trim();
    async function post(path,data,cookie=""){
      const response=await fetch(base+"auth/"+path,{method:"POST",headers:{Origin:"https://example.invalid","Content-Type":"application/json",cookie},body:JSON.stringify(data)});
      if(!response.ok)throw Error(path+" "+response.status);
      return response.headers.get("set-cookie")||"";
    }
    const header=await post("sign-up/email",{email,password,name:"Prueba",invitation});
    if(!header.includes("Path=/lajjokalories")||!header.includes("HttpOnly"))throw Error("Cookie");
    const cookie=header.split(";")[0];
    const diary=()=>fetch(base+"meals?date=2026-01-01",{headers:{cookie}});
    if(!(await diary()).ok)throw Error("Sesión");
    const [code,name,brand,kcal,protein,carbs,fat]=productsForTest(await (await fetch(new URL("../catalog/chile.json",base))).json());
    function productsForTest(rows){return rows.find(r=>r[0]==="7802900392055")}
    const entry={date:"2026-01-01",time:"13:30",name:name+" · "+brand+" · 100 g",kcal,protein,carbs,fat};
    const write=await fetch(base+"meals",{method:"POST",headers:{Origin:"https://example.invalid","Content-Type":"application/json",cookie},body:JSON.stringify(entry)});
    if(!write.ok||!(await (await diary()).json()).some(m=>m.name===entry.name&&m.kcal===kcal))throw Error("Registro de catálogo");
    const root=new URL("../",base);
    const landing=await (await fetch(root,{headers:{cookie}})).text();
    if(!landing.includes("¿Qué comiste")||!landing.includes("Mi diario")||landing.includes("Cerrar sesión"))throw Error("Portada con sesión");
    const access=await fetch(new URL("acceso",root),{headers:{cookie}});
    const privatePage=await access.text();
    if(access.url!==root.href+"diario"||!privatePage.includes("Cerrar sesión"))throw Error("Ingreso al diario");
    if(privatePage.includes("data-particles="))throw Error("Fondo público en el diario privado");
    await post("sign-out",{},cookie);
    if((await diary()).status!==401)throw Error("Revocación");
    const locked=await fetch(new URL("diario",root),{headers:{cookie}});
    if(locked.url!==root.href+"acceso")throw Error("Diario tras salir");
    await post("sign-in/email",{email,password});
    console.log("Alta, sesión privada, revocación y acceso bajo la subruta OK");
  })()'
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
