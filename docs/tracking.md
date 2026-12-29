# Seguimiento privado

Aplicar una vez `migrations/005-tracking.sql` después de `001-identity.sql`. Las tres tablas referencian a `"user"(id)` con borrado en cascada. El nombre del perfil se guarda aparte del nombre de acceso. El servidor toma el titular de la sesión y responde con `Cache-Control: private, no-store`.

## Lectura

`GET /api/tracking?date=2024-02-29` exige una sola fecha civil válida en formato YYYY-MM-DD (años 0001 a 9999). Solo el agua depende de la fecha. Una cuenta nueva recibe `{"profile":null,"waterMl":0,"favorites":[]}`.

```json
{
  "profile": {"name":"Ana","kcal":2000,"protein":100,"carbs":250,"fat":65,"heightCm":165,"targetKg":61.5},
  "waterMl": 500,
  "favorites": [{"id":"1d6ffada-ae63-4208-8e39-d21e705ac8bf","name":"Pan","kcal":120,"protein":3.5,"carbs":20,"fat":1}]
}
```

## Escritura

`POST /api/tracking` requiere el origen de la aplicación y un cuerpo de hasta 8192 bytes en UTF-8 con `Content-Type: application/json`. Enviar un objeto por petición, sin parámetros de consulta ni campos adicionales. Cada operación correcta devuelve HTTP 200 con `{"ok":true}`.

```jsonl
{"kind":"profile","profile":{"name":"Ana","kcal":2000,"protein":100,"carbs":250,"fat":65,"heightCm":165,"targetKg":61.5}}
{"kind":"water","date":"2024-02-29","waterMl":500}
{"kind":"favorite","meal":{"name":"Pan","kcal":120,"protein":3.5,"carbs":20,"fat":1}}
{"kind":"remove","id":"1d6ffada-ae63-4208-8e39-d21e705ac8bf"}
```

El perfil se reemplaza completo. Los nombres admiten de 1 a 200 unidades UTF-16 tras recortar espacios. Las cantidades deben ser números finitos no negativos. La meta calórica y la estatura deben ser positivas. targetKg puede ser null o un número positivo. El comando profile puede incluir settings con el contrato de [actividad](wellness.md). Se guardan en una sola transacción. El agua reemplaza el total diario y admite enteros entre 0 y 2147483647 ml. Cada alta de favorito crea un UUID que se obtiene al consultar la lista, ordenada por nombre e ID. La eliminación es idempotente y devuelve la misma respuesta si el UUID no existe o pertenece a otra cuenta.

Los errores incluyen 400 por datos inválidos, 401 por falta de sesión, 403 por origen incorrecto, 413 por exceso de tamaño y 415 por tipo de contenido incorrecto.

## Pruebas

Ejecutar `node_modules/.bin/tsx --test tests/tracking.test.ts`. Para incluir las dos sesiones reales, definir `APP_TEST_DATABASE_URL` con una base PostgreSQL de pruebas en 127.0.0.1 sin parámetros de consulta. La prueba crea un esquema temporal, aplica ambas migraciones y elimina el esquema al terminar.
