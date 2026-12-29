# Actividad, sueño y preferencias

Aplicar `migrations/006-wellness.sql` después de las migraciones anteriores. Las rutas de Next indicadas aquí son relativas al prefijo público `/lajjokalories`. Todas las respuestas JSON llevan `Cache-Control: private, no-store`. Cada POST exige JSON UTF-8 de hasta 4096 bytes, sin parámetros de consulta ni claves adicionales.

## Uso desde la aplicación

`GET /api/wellness?date=2024-02-29` requiere sesión y una única fecha civil local válida en formato `YYYY-MM-DD` (años 0001 a 9999). La fecha se guarda sin convertirla a UTC. Ejemplo para una cuenta nueva:

```json
{
  "settings": null,
  "daily": { "activeKcal": null, "steps": null, "sleepMinutes": null },
  "connected": false
}
```

Las preferencias y la conexión pertenecen a la cuenta. Solo las métricas dependen de la fecha. `connected` indica que existe una credencial vigente. No confirma que un iPhone haya enviado datos.

`POST /api/wellness` requiere sesión y un encabezado `Origin` que coincida con el origen de `BETTER_AUTH_URL`. Enviar uno de estos objetos por solicitud:

```jsonl
{"kind":"settings","settings":{"age":35,"sex":"F","pal":1.6,"kg":63.5,"cm":170}}
{"kind":"daily","date":"2024-02-29","daily":{"steps":8000,"sleepMinutes":null}}
{"kind":"connect"}
{"kind":"revoke"}
```

- `settings` reemplaza todas las preferencias. La fórmula admite edad entera de 19 a 78 años, sexo `M` o `F`, PAL de 1.4 a 2.5, peso de 30 a 300 kg y altura de 120 a 230 cm.
- `daily` cambia al menos una métrica. Se conservan las omitidas. Con sesión, enviar `null` borra el valor y cero registra un cero explícito.
- `connect` devuelve `{"token":"…"}` una sola vez e invalida el anterior. La base guarda únicamente su digest SHA-256. Si se pierde, generar otro.
- `revoke` desactiva la credencial y conserva las métricas. Eliminar la cuenta elimina también preferencias, métricas y conexión.

Salvo `connect`, los POST exitosos devuelven `{"ok":true}`.

## Atajo opcional de iPhone

Tras desplegar la migración y la ruta, genera la credencial desde la aplicación con `connect`. El servidor no accede a Salud por su cuenta. Estos pasos describen una configuración manual pendiente de verificación en un iPhone.

1. Crea un atajo y elige el día local que quieres registrar. Usa «Formatear fecha» con el formato personalizado `yyyy-MM-dd`.
2. Para probar, introduce los totales manualmente. Si usas muestras de Salud, concede solo los permisos necesarios. Evita duplicar fuentes o sumar intervalos de sueño superpuestos. Omite las métricas sin datos.
3. En [Obtener contenido de URL](https://support.apple.com/en-ge/guide/shortcuts/apd58d46713f/10.0/ios/27), configura POST a `https://lajjolab.com/lajjokalories/api/wellness/sync`. Añade `Authorization: Bearer TU_TOKEN` y `Content-Type: application/json`. Mantén el token fuera de la URL, registros y atajos compartidos.
4. Elige cuerpo JSON. Usa texto para la fecha y números para una o más métricas. Sustituye los valores del ejemplo por las variables del atajo.

```json
{ "date": "2024-02-29", "activeKcal": 325.5, "steps": 8000, "sleepMinutes": 455 }
```

5. Ejecuta el atajo y comprueba `{"ok":true}` y los valores del día en la cuenta. Si deseas una automatización personal, configúrala después de esta prueba.

Se aceptan de 0 a 20000 kcal activas, de 0 a 200000 pasos enteros y de 0 a 1440 minutos enteros de sueño. Envía totales absolutos. Repetir el envío reemplaza los campos incluidos, incluso si se editaron manualmente. El token solo permite escribir métricas numéricas de su cuenta. No permite leer, borrar con `null` ni modificar preferencias.

Un 400 indica datos inválidos, 401 credencial o sesión inválida, 403 origen rechazado, 413 cuerpo demasiado grande y 415 formato incorrecto. El límite por conexión es de 60 escrituras en una ventana de un minuto. Ante 429 espera un minuto antes de reintentar.
