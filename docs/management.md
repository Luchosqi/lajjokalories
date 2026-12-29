# API privada de gestión

Ambas rutas usan la cookie de sesión de Better Auth y responden con `Cache-Control: private, no-store`, incluso ante errores. Una sesión ausente recibe 401. Los errores devuelven JSON con un campo `error` genérico.

## POST /api/admin/invitations

Requiere que el identificador de la sesión coincida con `ADMIN_USER_ID` y que `Origin` coincida con el origen de `BETTER_AUTH_URL`. Si falta el administrador configurado, el usuario es otro o el origen es incorrecto o ausente, devuelve 403.

Enviar `Content-Type: application/json` y únicamente `{"email":"persona@example.org"}`. Se eliminan los espacios exteriores y se normaliza a minúsculas. El éxito devuelve 201 con `{"invitation":"<código>"}`. Entregar el código por un canal privado. La API no envía correo. El registro usa el campo `invitation` junto al mismo correo. El código es de un solo uso, caduca a las 24 horas y se invalida al emitir otro para ese correo. Solo se persiste su hash.

PostgreSQL aplica una ventana de un minuto desde el primer intento autorizado, compartida entre instancias. Cuenta hasta 10 intentos por administrador, incluidos cuerpos inválidos. Los adicionales reciben 429. El formato incorrecto devuelve 400, un cuerpo de más de 2048 bytes devuelve 413 y otro tipo de contenido devuelve 415.

## GET /api/export

Sin parámetros. La sesión determina el titular incluso para el administrador. Devuelve 200 con JSON adjunto en `lajjokalories.json`. La lectura usa una única instantánea de PostgreSQL y abarca todas las fechas. El archivo contiene datos personales y debe guardarse en privado.

- `profile` contiene nombre, metas nutricionales, `heightCm` y `targetKg`, o vale `null` si falta.
- `water` contiene `date` y `waterMl` por día registrado.
- `favorites` contiene `id`, nombre y valores nutricionales.
- `meals` añade `date` y `time` a los campos de favoritos.
- `weights` contiene `id`, `date` y `kg`.

- `settings` contiene los datos de la calculadora, o `null`.
- `recipes`, `activity` y `measurements` incluyen recetas, actividad y mediciones corporales del titular. No se exporta el código de Atajos ni su digest.

Las colecciones vacías se representan con `[]`. Los campos nutricionales y de nombre son `name`, `kcal`, `protein`, `carbs` y `fat`. Se excluyen identificadores de usuario, credenciales, sesiones, invitaciones y tablas internas.

## Verificación

`bash scripts/test-postgres.sh` ejecuta la suite en una base desechable con Docker. Para ejecutar solo estas pruebas, usar `NODE_ENV=test npx tsx --test tests/management.test.ts` con `APP_TEST_DATABASE_URL` apuntando a una base desechable ya migrada en 127.0.0.1. La integración crea cuentas y registros sintéticos.
