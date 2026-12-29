# Cuotas de visión

Aplicar `migrations/003-quota.sql` una vez después de las migraciones anteriores. Se usa la misma `DATABASE_URL` que el diario. Configurar en todas las réplicas el mismo `VISION_BUDGET_USD` (por ejemplo, `5.00`, hasta ocho dígitos enteros y seis decimales con punto). Si falta, es inválido o vale cero, se bloquean los análisis. Es un presupuesto acumulado sin reinicio automático. Para ampliar el saldo, aumentar el total configurado. Configurar `ADMIN_USER_ID` con el ID del único usuario autorizado a consultar agregados. Sin ese valor nadie obtiene los totales. Ver [visión](vision.md) para configuración y privacidad del proveedor.

## Contrato HTTP

Todas las respuestas son privadas y sin caché. Se requiere sesión (401). El POST requiere origen coincidente con `BETTER_AUTH_URL` y consentimiento explícito (403).

- `POST /api/vision` recibe JPEG binario con `Content-Type: image/jpeg` y `X-Photo-Consent: yes`. Máximo 4 MiB incluso sin Content-Length (413). Tipo incorrecto devuelve 415 e imagen inválida 400. Devuelve solo `{meal, questions}` según el [contrato del adaptador](vision.md), incluso si meal es null. No escribe en el diario. Una cuota agotada devuelve 429. Fallos del proveedor devuelven 502 o 504 y la clave ausente devuelve 503.
- `GET /api/vision` devuelve `{used, limit}` del usuario autenticado. El límite es 10 por día civil de America/Santiago, según el reloj de PostgreSQL al reservar.
- `GET /api/admin/usage` devuelve `{spentUsd, reservedUsd, budgetUsd, requests}` global o 403. Los contadores incluyen intentos en curso y errores potencialmente cobrables.

## Contabilidad

Una transacción bloquea la fila global, comprueba que gastos más reservas más USD 0,05 caben en el presupuesto, incrementa el contador diario condicionado al límite y crea una reserva única. El análisis empieza después del commit. La segunda transacción elimina la reserva una sola vez y suma el coste declarado, incluso en errores. Si se desconoce, imputa USD 0,05. Solo imagen inválida o clave ausente revierten ambos contadores. Si se interrumpe el proceso queda una reserva pendiente que sigue consumiendo saldo hasta conciliación manual. No caduca por tiempo.

Los USD 0,05 son un margen operativo para una imagen reducida y 1200 tokens de salida. Revisarlo antes de cambiar modelo, precios o límites. El tope controla admisiones. Si el proveedor cobra más que la reserva, se registra el importe completo y el gasto real puede superar el tope. Configurar también un límite en el proveedor para acotar la facturación externa.

La base conserva totales, identificador de usuario y conteo por día, y para pendientes un UUID e importe. No se guardan fotos, respuestas ni datos nutricionales en estas tablas. Para probar, ejecutar `npm test` con `APP_TEST_DATABASE_URL` apuntando a PostgreSQL de prueba en 127.0.0.1 con permiso de crear esquemas y las migraciones aplicadas. La prueba de cuota crea y elimina su propio esquema, usa imágenes sintéticas y simula la red.
