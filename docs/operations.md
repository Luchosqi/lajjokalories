# Operación de LajjoKalories

## Beta privada

El servicio de la VPS usa `PRIVATE_BETA=1` en el archivo privado de configuración. La raíz muestra la portada pública, incluso con sesión. El acceso está en `/lajjokalories/acceso` y el diario protegido en `/lajjokalories/diario`. Tanto la emisión web de invitaciones como el alta de cuentas responden 403 aunque se presente un código vigente. Los usuarios existentes conservan el acceso y la cuenta administradora puede consultar consumo. El proxy mantiene la ruta con su prefijo y añade `X-Robots-Tag: noindex, nofollow`. Mantener este modo durante las actualizaciones. Verificar el valor antes de recrear la aplicación. La comprobación de salud por sí sola no verifica el cierre de las altas.

La puesta en marcha inicial se hizo antes de publicar la ruta. Solo se habilitó la activación por invitación mientras se creaban las tres cuentas. Tras cerrar las altas se recreó el servicio de aplicación, se comprobó el rechazo de altas y se habilitó la ruta HTTPS. La imagen corresponde al SHA registrado en `/opt/lajjokalories/REVISION`.

El cron de la VPS genera el respaldo a las 03:30 hora del servidor. El temporizador de usuario `lajjokalories-backup.timer` descarga la copia a las 05:00 de Santiago o al reanudar la sesión si el PC estaba apagado. Los archivos de unidad de `scripts/ops/` suponen la ubicación actual de vps-creativva. Para comprobar la última ejecución usar `systemctl --user status lajjokalories-backup.service`. El archivo de configuración tiene una copia cifrada local separada. Renovarla cuando se cambien secretos.

## Ensayo local

Desde la raíz, con Bash, Docker Compose v2 reciente, OpenSSL y age instalados, ejecutar `scripts/ops/smoke.sh`. Descarga dependencias de construcción si faltan. Precargar `postgres:16-alpine` y `caddy:2`. Usa un proyecto aleatorio, dos redes internas, datos sintéticos y una identidad age temporal. Valida Caddy con una autoridad local efímera, comprueba el reemplazo de X-Real-IP y el rechazo HTTP 413, construcción, salud, invitación, permisos, migración adicional, repetición, reversión tras un error intencional y restauración. Solo elimina recursos de su ensayo. No ejecutarlo en la VPS.

## Preparación en la VPS compartida

Seguir las reglas de vps-creativva y sus envoltorios autorizados. Reservar `/opt/lajjokalories` para esta entrega. Instalar allí compose.yaml, migrations y scripts/ops del mismo SHA que la imagen. No mezclar con el docker-compose.yml de plantilla. Mantener los scripts ejecutables y SQL legible por UID 1000. Construir preferentemente en CI para la arquitectura de la VPS con `docker build -t lajjokalories-app:local .` y transferir la imagen verificada mediante registro privado o docker save/load. La alternativa local con el árbol completo es `docker compose build app`. No pasar secretos al build.

Crear una sola vez `.env` con `install -m 600 .env.example .env` y editar en privado. Generar tres valores independientes de 64 caracteres hexadecimales en minúscula con `openssl rand -hex 32`. POSTGRES_PASSWORD inicializa el volumen y autentica al migrador. APP_PASSWORD corresponde a lk_app y se instala al migrar. BETTER_AUTH_SECRET debe ser estable. Mantener OPENROUTER_API_KEY vacío salvo activación autorizada y revisión de docs/vision.md. Custodiar una copia externa de los secretos. Restringir el acceso al daemon Docker, que permite leer el entorno. Evitar imprimir `docker compose config` sin -q, inspecciones completas, trazas de shell o registro de SQL. Para rotar la clave de postgres usar primero `\password postgres` en psql y sincronizar .env antes de recrear los servicios.

Configurar VISION_BUDGET_USD como tope acumulado y ADMIN_USER_ID como titular autorizado según [cuotas](quota.md). El valor inicial 0 deshabilita el análisis hasta decidir el presupuesto y configurar el proveedor. La reserva de USD 0,05 por intento es una estimación. Configurar también el límite del proveedor.

El origen BETTER_AUTH_URL es https://lajjolab.com y la aplicación se sirve en https://lajjolab.com/lajjokalories/. El prefijo se compila desde src/paths.ts. Las cookies llevan nombre propio y Path=/lajjokalories. Todas las aplicaciones del dominio comparten origen de navegador. Una ruta distinta no aísla JavaScript de otro sitio del mismo origen. Mantener únicamente servicios de confianza en ese origen. Solo la app se conecta a la red externa web. Tratar a sus demás miembros como confiables, pues pueden acceder directamente a Next y falsificar cabeceras. Si hay servicios sin confianza, acordar una red exclusiva con el proxy y definir PROXY_NETWORK. No publicar puertos. La base PostgreSQL 16 usa el volumen lajjokalories_pgdata. El migrador es un proceso de una sola ejecución, sin reinicio. La app no recibe la clave de postgres.

## Instalación y actualización

Ejecutar desde /opt/lajjokalories. En actualizaciones, conservar la imagen anterior con `docker tag lajjokalories-app:local lajjokalories-app:previous` **antes** de reemplazarla. Guardar también el SHA y los archivos anteriores. Detener la app durante el mantenimiento, respaldar antes de migrar y abortar ante cualquier fallo.

```sh
set -e
docker compose config -q
docker compose stop app
docker compose up -d --wait db
scripts/ops/backup.sh
docker compose up -d --no-build --pull never --wait --wait-timeout 120
docker compose ps -a
docker compose logs --tail 30 migrate
```

Preparar age antes de estos pasos. El primer respaldo de una base vacía aún carece de tablas. Tras instalar, repetir el respaldo y comprobar su restauración. Esperar db y app saludables y migrate con salida 0. La comprobación de Next usa GET /lajjokalories/ y la de PostgreSQL pg_isready. Verificar además un inicio de sesión y una lectura autenticada. Si falla, conservar el volumen y revisar el estado antes de reintentar. Para volver a una imagen compatible con el esquema actual, reetiquetar :previous como :local y ejecutar `docker compose up -d --no-deps --no-build app`. Si hay incompatibilidad, recuperar en un volumen nuevo y validar antes de conmutar. No borrar el volumen original.

Las migraciones son SQL de confianza, revisado y ejecutado como postgres. Añadir archivos como `003-nombre.sql` en orden ASCII creciente, sin cambiar los anteriores, incluidos sus saltos de línea. Usar SQL transaccional sin instrucciones de control de transacción ni comandos psql. Se admite la envoltura simple BEGIN; … COMMIT; de los archivos iniciales. El lote y ops.history comparten transacción y bloqueo asesor. Se rechazan cambios de nombre, orden o SHA-256. No adoptar automáticamente bases preexistentes sin historial. Las tablas de public reciben permisos CRUD y las secuencias uso y lectura para lk_app. Reservar otros esquemas para datos administrativos. Para ejecutar solo el migrador con db saludable usar `docker compose run --rm --no-deps migrate`.

## Publicación y primera cuenta

Guardar una copia de /opt/proxy/sites/lajjolab.caddy y añadir el contenido de deploy/lajjokalories.caddy dentro del bloque existente de lajjolab.com antes del manejador general. Usar handle para conservar el prefijo que Next espera. No crear un segundo sitio, ni sustituir los manejadores de otros proyectos. Verificar la raíz y las rutas vecinas antes y después de recargar. Caddy gestiona HTTPS, reemplaza X-Real-IP con el par TCP, limita autenticación a 32 KiB y el resto a 11 MiB con un máximo adicional de 4 MiB en la ruta de visión. Mantener los límites de aplicación y los contadores de docs/identity.md. Si hay otro proxy delante, revisar la cadena de confianza.

```sh
docker exec proxy-caddy caddy validate --config /etc/caddy/Caddyfile &&
  docker exec proxy-caddy caddy reload --config /etc/caddy/Caddyfile
curl -fsS https://lajjolab.com/lajjokalories/ >/dev/null
docker compose exec app node invite.cjs persona@example.org
```

Emitir la invitación solo en terminal privada. Entregar el código por canal privado, sin incluirlo en URL ni logs. Caduca en 24 horas y reemitirlo invalida el anterior. Comprobar desde vps-creativva con scripts/estado, seguir su limpieza autorizada y registrar dominio, contenedores, volumen y cron en su inventario al desplegar.

## Respaldo y recuperación

Seguir docs/respaldos.md de vps-creativva para generar la identidad age en el PC y guardar una segunda copia segura. Instalar solo su parte pública en /opt/lajjokalories/respaldo.age.pub. Instalar age en ambos equipos. El script transmite pg_dump custom a age y falla sin destinatario. Guarda archivos .dump.age con suma relativa en /var/backups/lajjokalories, diarios por 14 días y domingos por 8 semanas. No incluye .env ni archivos externos. Crear el enlace `ln -s scripts/ops/backup.sh /opt/lajjokalories/backup.sh` y programar en /etc/cron.d/lajjokalories-backup con salto final.

```cron
30 3 * * * root /opt/lajjokalories/backup.sh >> /var/log/lajjokalories-backup.log 2>&1
```

Desde el PC ejecutar a diario `scripts/traer-respaldos lajjokalories` de vps-creativva. Investigar errores de suma o antigüedad mayor de 26 horas. Tras instalar y mensualmente, comprobar el archivo local desde este repo y contrastar los recuentos con los esperados.

```sh
scripts/ops/verify-restore.sh "$archivo" "$HOME/.config/vps-respaldos/lajjokalories.age"
```

Para recuperación real usar otro proyecto Compose con volumen nuevo y red de prueba aislada, mismo SHA y PostgreSQL 16. Levantar solo db y verificar que lk esté vacía. Desde el PC, con pipefail, transmitir `age -d -i "$identidad" "$archivo"` por canal privado autorizado a `docker compose exec -T db pg_restore -U postgres -d lk --single-transaction --no-owner --no-acl` en el destino nuevo. No copiar la identidad privada. Ejecutar el migrador para reconstruir permisos, validar historial, recuentos y acceso de la app antes de cambiar tráfico con autorización. Conservar el origen hasta verificar recuperación.
