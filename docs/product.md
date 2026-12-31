# Cómo funciona el buscador de alimentos

El diario abre **Buscar comida** con el cursor en el campo de búsqueda. Escribe un alimento, una marca o un código. Al elegir un resultado, la app muestra porciones, la hora y los nutrientes estimados. **Agregar al diario** guarda una copia con la cantidad en el nombre. Las actualizaciones del catálogo no cambian lo que ya registraste. Las recetas y los favoritos siguen siendo privados.

En la portada puedes probar el mismo buscador sin iniciar sesión. La búsqueda se ejecuta en el navegador. Al entrar en el buscador se descarga un único archivo de marcas. Si la descarga falla, siguen disponibles los alimentos básicos y se ofrece reintentar. No enviamos a un proveedor cada nombre que escribes. La consulta mundial por código se reserva para el lector del diario con sesión.

## Procedencia y actualización del catálogo

- Los 102 alimentos básicos usan [USDA FoodData Central, SR Legacy, abril de 2018](https://fdc.nal.usda.gov/download-datasets/). El archivo `scripts/catalog/basics.tsv` asigna un nombre, un peso orientativo y sinónimos en español al código NDB. Cada ficha enlaza al registro FDC. Las medidas caseras son aproximadas. Buscar «marraqueta» también sugiere pan francés como referencia genérica.
- Los 8.767 códigos de [chile.json](../public/catalog/chile.json) proceden de [Open Food Facts](https://world.openfoodfacts.org/data), extracto de diciembre de 2026. Esta base derivada se distribuye bajo [Open Database License 1.0](https://opendatacommons.org/licenses/odbl/1-0/) y se puede [descargar en JSON](https://lajjolab.com/lajjokalories/catalog/chile.json). Incluye fichas etiquetadas con Chile o con prefijo 780. El prefijo no prueba fabricación ni venta actual en Chile.
- El generador comprobó dígito de control, nombre, presencia de los cuatro valores y coherencia aproximada entre energía y macros. No comprobamos las 8.767 etiquetas físicas. Los productos pueden cambiar de formulación. La unidad se infiere de la porción o del envase. Verifica g y ml en líquidos y polvos. Si no hay porción legible, se muestran directamente 50, 100 y 200 g o ml.

Cada fila de marcas contiene código de barras (texto), nombre, marca, kcal, proteínas, carbohidratos, grasas, tamaño de porción opcional y unidad. Los cuatro nutrientes corresponden a 100 g o 100 ml. Los dos conjuntos se almacenan por separado y se consultan juntos en memoria.

Para generar de nuevo los archivos desde la raíz, con Python 3 y sin datos de usuarios, ejecutar cada orden por separado. La exportación mundial ocupa más de 1 GB comprimida y cambia con el tiempo.

```sh
curl -fLO https://fdc.nal.usda.gov/fdc-datasets/FoodData_Central_sr_legacy_food_csv_2018-04.zip
python3 scripts/catalog/usda.py FoodData_Central_sr_legacy_food_csv_2018-04.zip
set -o pipefail
curl -fsSL https://openfoodfacts-ds.s3.eu-west-3.amazonaws.com/en.openfoodfacts.org.products.csv.gz | gzip -dc | python3 scripts/catalog/openfoodfacts.py
npx --no-install tsx --test tests/catalog.test.ts
```

Antes de publicar, revisar diferencias de cobertura y unidades, cambiar la versión de la URL en `src/app/catalog.tsx` y actualizar los recuentos. El volcado mundial queda fuera de Git.

## Consulta externa por código

La API se identifica con la URL pública del proyecto. Un correo operativo válido en `OFF_CONTACT_EMAIL` sustituye esa URL. Si el valor configurado tiene formato inválido, devuelve 503. No requiere clave.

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
