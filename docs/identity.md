# Cuentas por invitación

Configurar en el servidor `DATABASE_URL` (PostgreSQL), `BETTER_AUTH_SECRET` (secreto aleatorio de al menos 32 caracteres, igual en todas las instancias) y `BETTER_AUTH_URL` (origen HTTPS sin ruta). En desarrollo se admite HTTP en localhost o loopback. Aplicar una vez `migrations/001-identity.sql` con el rol de migraciones. La clave de usuario es `"user"(id)` de tipo text.

## Emitir una invitación

Con DATABASE_URL ya exportada en una terminal privada, ejecutar `npx --no-install tsx src/server/identity/invite.ts persona@example.org`. Requiere las dependencias de desarrollo. La salida contiene el código completo. Entregarlo solo al destinatario por un canal privado. Evitar URLs, registros y terminales compartidas. Se almacena su SHA-256. Reemitir para el mismo correo invalida el código anterior. Caduca en 24 horas. La invitación autoriza un alta y no restablece contraseñas ni marca el correo como verificado.

## Contrato HTTP

Todas las rutas están bajo `/api/auth`. Enviar cookies del mismo origen. Cada POST requiere Origin igual al origen configurado y Content-Type application/json.

- POST `/sign-up/email` recibe exactamente `{name, email, password, invitation}`. Nombre de 1 a 100 caracteres, contraseña de 12 a 128 y código de 43. Normaliza el correo a minúsculas. La operación condicional, el usuario, la credencial y la sesión comparten una transacción. Un fallo revierte el consumo.
- POST `/sign-in/email` recibe `{email, password}`. Tanto el alta como el ingreso devuelven la respuesta de Better Auth con cookie de sesión. No guardar el token en almacenamiento del navegador.
- GET `/get-session` consulta la sesión. POST `/sign-out` recibe `{}` y la revoca.
- Se rechazan otras rutas. Datos inválidos devuelven 400, origen o invitación rechazados 403, límite excedido 429 y fallos de infraestructura pueden devolver 503. Las cookies son HttpOnly, SameSite=Lax y Secure sobre HTTPS.

Desde el servidor, importar `getUserId(request: Request): Promise<string | null>` de `@/server/identity`. Devuelve null sin sesión válida. Ante errores de configuración o base de datos puede lanzar una excepción. Rechazar la operación si falla y filtrar cada acceso por el id devuelto. Los demás endpoints deben aplicar sus propios controles de origen y frecuencia.

## Operación y pruebas

El proxy debe sobrescribir X-Real-IP con la IP del cliente y bloquear el acceso directo al servidor. Configurar también un límite de tamaño de petición en el proxy. Los contadores de PostgreSQL permiten por IP y ruta 10 POST o 120 GET por minuto en ventanas fijas. Sin IP válida se comparte un contador por ruta. No confiar en cabeceras proporcionadas por clientes externos.

`npm test` incluye la prueba de integración si se exporta `IDENTITY_TEST_DATABASE_URL` con una URL PostgreSQL local sin parámetros y permiso para crear esquemas. Usar una base de pruebas desechable. La prueba crea y elimina un esquema aleatorio, fuerza un fallo y comprueba concurrencia, revocación y límites. Ejecutar también `npm run typecheck`.
