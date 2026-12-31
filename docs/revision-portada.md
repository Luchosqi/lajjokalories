# ¿Se entiende cómo anotar la primera comida?

> Consejo simulado con Marketing Council. Las perspectivas se basan en publicaciones de los autores. Ninguno participó en esta revisión.

La persona que llega quiere saber cuánto puede comer y todavía no maneja los números de nutrición. La beta está cerrada. ¿Qué puede probar antes de escribirle a Luis o de tener una cuenta?

## Tres perspectivas sobre la portada

April Dunford aborda la alternativa que la persona usa hoy. Ann Handley revisa el lenguaje. Claude Hopkins discrepa con una portada centrada en contar la historia del producto y pide una prueba que se pueda completar.

### April Dunford y la alternativa actual

¿Qué haría alguien sin LajjoKalories? Tal vez usaría Fitia. También podría sacar una foto, dejar el plato sin anotar o escribir «pan con palta» en una nota. La última posibilidad explica por qué un formulario de gramos y nutrientes puede perder al usuario en el primer intento. Es una hipótesis que conviene contrastar con los tres participantes de la beta.

Al aplicar [Positioning and Competition](https://www.aprildunford.com/post/positioning-and-competition), el atractivo para este grupo es reconocer la comida y elegir una cantidad familiar. [Fitia documenta distintas formas de registrar comidas](https://fitia.app/es/ayuda/articulos/registrar-comidas-fitia/). La referencia sirve para organizar las entradas. El catálogo de LajjoKalories tiene [fuentes propias y límites concretos](product.md).

**Decisión.** Dar prioridad al buscador y dejar la cámara al lado. Una sola pantalla para elegir la cantidad y guardar.

### Ann Handley y la voz del lector

¿Qué preguntaría alguien en la cocina al llegar a casa? Es más fácil imaginar «¿Cuánto me queda para la once?» que «Una meta que entiendes». La once sitúa la pregunta en Chile y le da un momento del día. Quien quiera la respuesta puede obtenerla mirando las cifras.

La lectura de [How to Write Like Robots Can’t](https://annhandley.com/how-to-write-like-robots-cant/) orienta la edición hacia detalles reconocibles. Una tostada con media palta permite explicar por qué una foto requiere corrección. El ejemplo de la semana muestra por qué interesa el promedio incluso si el jueves fue distinto.

**Decisión.** Usar la comida y la pregunta concreta para presentar cada cálculo. Dejar el detalle técnico para las preguntas frecuentes.

### Claude Hopkins y la prueba del producto

¿Cuál es la muestra que puede llevarse el visitante? Si escribe la marca que compra cada semana, el resultado le permite juzgar la cobertura. Si cambia la cantidad, ve el cálculo. Ambas acciones tienen más valor para esa decisión que un mensaje redactado de antemano para WhatsApp.

Los capítulos sobre muestras y campañas de prueba de [Scientific Advertising](https://www.loc.gov/item/23009362/) llevan a objetar el recorrido anterior. Pedir contacto tan pronto genera una conversación antes de que la persona sepa si la aplicación reconoce su comida.

**Decisión.** Probar el catálogo desde el primer botón. Mantener el precio y el estado de la beta a la vista, con el contacto junto a las condiciones de acceso.

## Dónde discrepan

1. **Mostrar la búsqueda o empezar con la historia de la palta.** Handley da prioridad a reconocer una escena propia. Hopkins pide una prueba con un producto elegido por el visitante. Conservamos la imagen y damos acceso directo al buscador. Para decidir qué destacar, observar qué recorrido permite explicar la porción sin ayuda.
2. **Amplitud o sencillez.** Una búsqueda por marca expone los huecos del catálogo que preocupan a Hopkins. Dunford centra la promesa en anotar comidas cotidianas. Probar con cinco productos habituales de cada participante y una comida casera. Si faltan marcas, registrar cuáles con su permiso. Si aparecen y la gente se pierde, revisar el orden de resultados.

## Síntesis y próximos pasos

La portada deja probar el cálculo, explica el saldo del día y muestra la semana. La acción que importa en la beta es que alguien encuentre un alimento habitual y guarde la cantidad correcta sin pedir ayuda. Para la próxima prueba de usabilidad, pedir a cada participante que registre su último desayuno y explique por qué las calorías del reloj figuran aparte. Anotar obstáculos y dudas con permiso. Se requiere una muestra mayor para atribuir mejoras de conversión. No se instalaron rastreadores.

## Edición con Humanizer

Un [estudio exploratorio sobre GPT-3.5 y GPT-4 en español](https://matrix.aesla.org.es/RAEL/article/view/666) compara vocabulario, puntuación y estructura de las oraciones. Esas dimensiones orientaron la revisión. Una frase aislada no permite establecer su autoría.

- «Tus calorías, en una foto» omitía la alternativa de escribir y el paso de elegir porción. «¿Qué comiste hoy?» abre la conversación y el párrafo siguiente explica ambas entradas.
- «Una meta que entiendes» afirmaba el resultado sin demostrarlo. La portada ahora deja hacer la resta de 1.900 menos 1.350 y muestra las 550 kcal que quedan.
- Se quitaron frases de tranquilidad repetidas y se mantuvieron los avisos relevantes sobre el proveedor de IA, las estimaciones, el límite de uso y la beta.

## Comprobaciones de interfaz con Impeccable

Se revisaron capturas de la portada a 320, 390 y 1.360 px y del diario a 375 y 1.280 px. Se corrigió un salto de título, se separó el fondo del texto del anillo de progreso y se aumentó el tamaño de su leyenda en pantallas estrechas. El segundo análisis automático de la portada a 390 px y del diario de ejemplo a 375 px terminó sin avisos. Queda probar dispositivos físicos y lectores de pantalla.

En el diario de prueba se buscaron «yogurt soprole» y «palta». Dos porciones de 120 g del yogur de vainilla sumaron 202 kcal. La búsqueda por código devolvió el mismo envase. También se comprobó la alternativa a mano ante una búsqueda vacía de resultados y el acceso directo a la foto. El ensayo HTTPS con una cuenta temporal confirmó que una entrada de catálogo quedaba guardada tras volver a consultar el diario.
