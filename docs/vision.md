# Análisis de una comida

Importar `analyzeMeal(image: Buffer): Promise<MealAnalysis>` desde `@/server/vision` en Node.js. Inyectar `OPENROUTER_API_KEY` únicamente en el servidor. El llamador debe obtener consentimiento, autenticar, limitar el cuerpo antes de crear el Buffer y reservar cuota antes de invocar el adaptador.

```ts
type MealAnalysis = {
  meal: {
    name: string;
    portion: string;
    kcal: number;
    protein: number;
    carbs: number;
    fat: number;
  } | null;
  questions: { question: string; options: {label:string, kcal:number, protein:number, carbs:number, fat:number}[] }[];
  costUsd: number | null;
};
```

El borrador estima el total de la porción descrita en medidas caseras. La energía se expresa en kcal enteras y los macros en gramos. Si no se reconoce comida se devuelve `meal: null` con preguntas vacías. Hay hasta tres preguntas de selección única con dos a cinco opciones distintas. El prompt pide español de Chile. Zod valida la estructura y los rangos, pero el idioma y la precisión nutricional requieren revisión. La interfaz debe mostrar el texto como texto plano y permitir corregir y confirmar los valores. Cada opción describe diferencias aditivas respecto del plato base. El cliente recalcula desde el original, permite omitir preguntas y exige confirmar el resultado.

## Límites y privacidad

- JPEG, PNG o WebP de hasta 10 MiB y 25 millones de píxeles. Se rechazan varias páginas detectadas por sharp. Convertir HEIC antes de llamar. Sharp aplica la orientación, reduce el lado mayor a 1280 px como máximo y genera un JPEG de calidad 82 sin conservar metadatos. Los datos visibles en la foto permanecen en los píxeles.
- Sharp tiene un límite de 5 s de procesamiento. La solicitud a OpenRouter dispone de otros 15 s, con un máximo de 1200 tokens de salida. Se usa `google/gemini-3.1-flash-lite` sin reintentos de la aplicación, redirecciones, caché de Next, registros ni persistencia local.
- Cada solicitud exige `provider.zdr: true`, `data_collection: "deny"` y `require_parameters: true`. Antes de usar fotos reales, desactivar Safety Retention y el registro de prompts en la cuenta. Revisar las [reglas de enrutamiento de OpenRouter](https://openrouter.ai/docs/guides/routing/provider-selection). La disponibilidad de una ruta compatible queda pendiente de verificación con la cuenta de producción.

## Errores y consumo

`VisionError.code` puede ser `missing_key` o `invalid_image` antes del envío, y `timeout`, `provider` o `invalid_response` tras intentar la solicitud. Los errores no incluyen cuerpos del proveedor. `costUsd` refleja [usage.cost](https://openrouter.ai/docs/cookbook/administration/usage-accounting) y se conserva en el error si se pudo leer antes de rechazar el contenido. El valor `null` indica costo desconocido. Un intento fallido puede generar cargos.

Ejecutar `npm test` y `npm run typecheck`. Las pruebas usan imágenes sintéticas y sustituyen fetch sin contactar a OpenRouter.

## Entradas adicionales

El formulario permite describir una comida con el teclado o su dictado nativo. El navegador envía exclusivamente el texto confirmado, hasta 800 caracteres y 3200 bytes, a través de POST /api/vision con Content-Type text/plain y X-Text-Consent yes. El dictado depende del sistema operativo. La app no graba audio.

La foto de la tabla nutricional usa el formato JPEG habitual y X-Photo-Kind label. La instrucción pide una sola columna por porción o por 100 g/ml y una respuesta vacía si no puede leerse. El usuario comprueba los valores, ajusta cuántas porciones consumió y confirma. Las tres modalidades usan el mismo presupuesto y contador diario. Los ensayos de proveedor son simulados.
