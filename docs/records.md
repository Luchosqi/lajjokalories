# Diario y peso

Aplicar una vez `migrations/002-records.sql` en PostgreSQL con DateStyle ISO.
Configurar `DATABASE_URL` solo en el servidor Node. El módulo abre el pool al
primer uso. Cada proceso usa hasta cinco conexiones.

Importar de `@/server/records`. El adaptador HTTP debe obtener `userId` de la
sesión autenticada en cada llamada. Es texto opaco obligatorio y se conserva
exactamente, incluso los espacios exteriores. El aislamiento depende de los
filtros del módulo. Las tablas no incluyen RLS ni claves externas a cuentas.
Al eliminar cuentas habrá que borrar también sus registros.

| Operación asíncrona             | Resultado                                                     |
| ------------------------------- | ------------------------------------------------------------- |
| listMeals(userId, date)         | Meal[] del día, por hora y luego UUID                         |
| addMeal(userId, input)          | Meal creado a partir de todos sus campos salvo id             |
| deleteMeal(userId, id)          | true si se eliminó, false si falta o pertenece a otro titular |
| listWeights(userId)             | Weight[] por fecha ascendente y luego UUID                    |
| addWeight(userId, { date, kg }) | Weight con id, date y kg. Admite varias mediciones por día    |

El servidor genera UUID v4. Las altas rechazan campos adicionales. Usar
fechas civiles YYYY-MM-DD (años 0001 a 9999) y hora HH:mm de 24 horas sin
conversión de zona. El nombre recortado admite de 1 a 200 unidades UTF-16.
kcal, protein, carbs y fat son números finitos no negativos. kg es finito y
positivo. El repositorio conserva las cantidades confirmadas.

Tratar ZodError como entrada inválida. Devolver errores genéricos sin exponer
mensajes internos, parámetros SQL ni datos privados en respuestas o logs.

## Verificación local

`npm test` ejecuta las validaciones sin base. Para incluir aislamiento y
persistencia, aplicar la migración en una base local desechable y definir
`RECORDS_TEST_DATABASE_URL` con su URL al ejecutar las pruebas. La integración
crea dos titulares sintéticos y elimina sus registros al terminar.
