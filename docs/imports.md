# Importación privada de peso

En el navegador, `parseWeights(file: File)` de `@/domain/imports` devuelve
`Promise<{date: string, kg: number}[]>` en orden de lectura. Conserva las
repeticiones para que el servidor las cuente. No envía ni guarda el original.
Si falla la lectura, rechaza el archivo entero. Una exportación válida sin
pesos produce una lista vacía.

## Formatos locales

- CSV UTF-8 de hasta 16 MiB, con encabezado y una línea por medición.
  Admite coma, punto y coma o tabulador, comillas dobles y decimal con punto
  o coma. Si la coma separa columnas, entrecomillar los decimales con coma.
  Usar `date,kg`, `fecha;peso;unidad` o `Date,Weight (lb)`. La columna de
  unidad tiene prioridad. Sin indicación se asumen kg.
- XML UTF-8 de Apple Salud con raíz `HealthData`. Solo se leen valores de
  `Record` de tipo `HKQuantityTypeIdentifierBodyMass`. Se toma el día local
  de `startDate`, sin conversión a UTC. Las fechas empiezan por AAAA-MM-DD.
  Se aceptan kg, lb y lbs. Una libra equivale a 0,45359237 kg.
- ZIP de hasta 128 MiB y 10 000 entradas. Debe contener un único
  `export.xml` o `exportar.xml` sin cifrar, incluso dentro de una carpeta.
  Solo se descomprime ese archivo, verificando el CRC. Se limitan las lecturas
  individuales del ZIP a 8 MiB y el XML a 512 MiB tanto declarado como leído.

La lectura incremental limita a 50 000 pesos, 128 columnas, 65 536 unidades
UTF-16 por línea CSV o entre eventos de etiquetas XML y 64 niveles XML.
No se resuelven entidades externas.

## Escritura

Aplicar `migrations/004-imports.sql` después de `002-records.sql`.
Enviar únicamente los datos normalizados en lotes de 1 a 500 por
`POST /api/weights/import` con sesión, origen de la aplicación y
`Content-Type: application/json`. El cuerpo admite hasta 64 KiB.

```json
{"weights":[{"date":"2024-02-29","kg":70.5}]}
```

La respuesta 200 es `{"inserted":1,"skipped":0}`. Cada lote se inserta en
una sola sentencia. El servidor omite coincidencias exactas de cuenta,
fecha y kg ya visibles, incluidas las manuales. El índice único parcial
impide importaciones duplicadas simultáneas y mantiene la posibilidad de
registrar manualmente varias mediciones iguales. Los lotes previos quedan
confirmados si falla uno posterior. Se puede reintentar el envío.

Un cuerpo inválido devuelve 400, sesión ausente 401, origen incorrecto 403,
exceso de tamaño 413 y tipo de contenido incorrecto 415.

## Pruebas

Ejecutar `npx tsx --test tests/import*.test.ts`. Para incluir la prueba
concurrente, definir `APP_TEST_DATABASE_URL` con una base PostgreSQL local
desechable en 127.0.0.1 con las migraciones 002 y 004 aplicadas.
