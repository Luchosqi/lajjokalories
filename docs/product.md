# Productos por código de barras

Configurar `OFF_CONTACT_EMAIL` en el servidor con un correo operativo que se pueda enviar a Open Food Facts en el identificador `LajjoKalories/0.1.0 (correo)`. Sin correo válido, la consulta devuelve 503. No requiere clave.

`GET /api/products?barcode=7800000000001` requiere sesión. Acepta un único parámetro con 8, 12, 13 o 14 dígitos ASCII y conserva los ceros iniciales. Solo se comprueba el formato. Se consulta la API v2 mundial con Chile y español como preferencias, sin excluir importaciones. Se prefiere el nombre en español y se admite el general.

Ejemplo sintético de respuesta 200 por 100 g, con energía en kcal y macronutrientes en gramos.

```json
{"name":"Prueba","barcode":"7800000000001","kcal":40,"protein":1,"carbs":0,"fat":4}
```

`productPortion(product, grams)` en `src/domain/product.ts` devuelve una copia escalada sin redondear para gramos positivos y finitos. La consulta usa los campos `_100g` informados por el proveedor. En líquidos comprobar la etiqueta antes de aplicar una porción en gramos, porque la base puede ser 100 ml y no se convierte densidad.

Los errores devuelven `{error: string}`. 400 indica formato inválido, 401 falta de sesión, 404 producto desconocido y 422 nombre o nutrientes ausentes o inválidos. Se aceptan ceros explícitos, hasta 100 g por macro y 1000 kcal. 429 indica límite de consultas, 502 fallo del proveedor o respuesta inválida o superior a 64 KiB y 504 plazo de 5 segundos agotado.

Según la [documentación oficial](https://openfoodfacts.github.io/openfoodfacts-server/api/#rate-limits), las lecturas de producto admiten 15 solicitudes por IP por minuto. Se aplica una ventana móvil por proceso compartida entre usuarios, sin reintentos y con pausa de un minuto tras 429. Usar un solo proceso por IP de salida o coordinar el límite externamente entre réplicas. Las consultas simultáneas del mismo código comparten una petición. La caché en memoria conserva hasta 128 éxitos durante una hora. Las respuestas HTTP son privadas y llevan `no-store`.

Datos de [Open Food Facts](https://world.openfoodfacts.org/) bajo [ODbL 1.0](https://opendatacommons.org/licenses/odbl/1-0/). La cabecera `Link` de cada éxito enlaza la ficha y la licencia. Al presentar los datos, mostrar la atribución y ambos enlaces. Respetar la obligación de compartir bajo la misma licencia al redistribuir bases derivadas.

Ejecutar `npx --no-install tsx --test tests/product*.test.ts` para las pruebas con datos sintéticos y transporte simulado.
