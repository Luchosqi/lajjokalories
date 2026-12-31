# LajjoKalories · De la foto al diario

**Publicada en [LajjoKalories](https://lajjolab.com/lajjokalories/).** La portada presenta el servicio e incluye «Ingresar» o «Mi diario», según la sesión. El enlace anterior `/lajjokalories/presentacion` redirige a la portada. La [auditoría inicial](auditoria-ui-ux.md) documenta los cambios y los límites de la verificación. El guion que sigue conserva la propuesta de diseño.

La versión implementada abre con «¿Qué comiste hoy?» y permite [probar el catálogo](https://lajjolab.com/lajjokalories/#buscar) sin cuenta. La [revisión de la portada y el diario](revision-portada.md) recoge las decisiones de texto, diseño y pruebas. La pregunta sobre la palta introduce la demo. En escritorio el plato sigue el scroll y se reduce al ver el diario de ejemplo. En el teléfono se muestra la porción junto al selector. Las imágenes son ilustraciones fotorrealistas generadas para la app.

## Partículas al desplazarse

Las figuras del fondo se inspiran en el movimiento de [Vestige](https://vestige.cl/). Los dibujos son propios. Al bajar, los puntos forman una palta, una manzana, un código de barras, una llama, una mancuerna, un corazón y una hoja. Cada dibujo se coloca con su sección para que el recorrido se adapte al tamaño del buscador y de las respuestas abiertas.

El componente `FoodParticles` solo se monta en la portada. Usa un lienzo 2D decorativo que deja pasar los clics. Dibuja como máximo una vez por cuadro al desplazarse o cambiar el tamaño. La superficie se limita a 2,4 millones de píxeles y en móvil se generan menos puntos. Al ocultar la pestaña se suspende el dibujo. Con «Reducir movimiento» se desactivan las partículas y el desplazamiento suave. No hay servicios ni recursos gráficos externos para este efecto.

Para comprobarlo, baja hasta el buscador y vuelve al inicio. Repite con «Reducir movimiento». Abre una pregunta frecuente, comprueba la posición de la hoja sobre el precio y prueba la selección de una porción. El acceso y el diario se mantienen sin partículas.

**Plataformas.** La app completa y su página pública deben funcionar en el navegador de un computador, iPhone y Android sin instalar nada. La instalación como PWA es opcional. Con la misma cuenta se debe poder registrar una comida en el teléfono y consultarla desde el computador. Si el equipo carece de cámara, ofrecer carga de archivo y entrada manual.

## Qué debe entender la persona

Alguien que quiere perder grasa y nunca ha contado calorías debería poder responder tres preguntas tras probar la página. ¿Qué hago con una foto de mi desayuno? ¿Tengo que calcular mi propia meta? ¿Cuánto cuesta y con quién hablo?

**Texto propuesto para la portada**

> # ¿Cuánta palta le pusiste?
>
> Sácale una foto a tu comida. LajjoKalories estima las calorías y te deja ajustar la porción antes de guardar.
>
> **$2.000 CLP al mes** · Acceso por invitación
>
> **Pedir acceso por WhatsApp** · Probar con este desayuno ↓

En la cabecera, marca y «Ingresar». Mantener visibles la comida, el beneficio, el precio y la acción principal sin esperar a que termine una animación. En pantallas bajas puede continuar la foto en el siguiente tramo. La pregunta debe tener respuesta en la propia página.

## Guion visual e interacción

Una sola tostada pasa de ser una foto de desayuno a ser un registro del diario. Usar fotos originales del mismo plato, con luz lateral de mañana, la textura del pan visible y la palta como punto de color. Conservar la llama, Manrope, el fondo grafito `#101210` y el verde lima `#cafb71` de la app. Reservar el verde más brillante para la acción principal y la selección activa.

| Momento | Imagen en movimiento | Qué puede hacer la persona |
| --- | --- | --- |
| Portada | Plano cenital del plato que entra desde el borde y se asienta con un giro breve. Al empezar a bajar, la mesa se desplaza más despacio que el plato. | Ir a WhatsApp, ingresar o saltar directamente al ejemplo. |
| Encuadre | Al avanzar, el plato se centra y el borde de la foto se recoge hasta formar el encuadre de la cámara. Aparece «Ejemplo interactivo». | Seguir a su ritmo, volver hacia arriba o recorrer el contenido con teclado. |
| Porción | «¿Cuánta palta usaste?» Elegir «Un cuarto», «Media» o «Una entera» funde dos tomas alineadas del mismo pan con cantidades distintas. Cambia la estimación debajo. | Probar varias veces. Empezar en «Media». Conservar la elección al volver atrás y anunciar el cambio al lector de pantalla. |
| Diario | La misma foto se reduce junto al nombre de la comida y se desvanece. Queda la fila real del diario con la estimación elegida. Así se entiende que se guarda el registro y se descarta la foto. | «Ver en el diario de ejemplo» muestra el resultado y «Cambiar porción» vuelve a la pregunta. Desplazarse nunca confirma una comida. |
| Meta y progreso | El encuadre se abre para enseñar el plan guiado y después una semana de ejemplo con peso y cintura. El movimiento se detiene antes de la lectura. | Ver cómo se elige «Perder grasa y mantener músculo» o «Mantener mi peso», y cómo la rutina ayuda a estimar la meta sin rellenar calorías ni macros. |
| Cierre | Contacto estable con nombre, precio y acceso por invitación. | Pedir acceso, copiar el teléfono o entrar con una invitación existente. |

La demo toma los datos ilustrativos de [la tostada del escáner](../src/app/scan.tsx). Un cuarto da unas 205 kcal, media unas 260 y una entera unas 370. Recalcular siempre desde la base. No presentar estos valores como universales. El ejemplo es local, sin permisos, cámaras activas, llamadas a IA, cuentas ni escrituras. Si falla la foto, queda la explicación con la porción y su estimación.

**Referencias de movimiento.** En [Vesper de Scrolltide](https://www.scrolltide.co/templates/vesper) un objeto acompaña el recorrido hasta integrarse en la interfaz. En [Extra Napkins](https://www.scrolltide.co/templates/extra-napkins) el plato responde al toque. Adaptar ambos principios con fotografías y composición propias. Preparar tres tomas registradas desde el mismo ángulo, un fondo de mesa separado y una vista del diario con datos ficticios. Mantener todo el texto como HTML.

### Cómo se adapta el recorrido

- **Escritorio y tablet ancha.** Texto a la izquierda y plato en una zona fija temporal a la derecha durante la demostración. La imagen se alinea con la fila del diario al salir de esa sección. Ratón y teclado ofrecen las mismas acciones.
- **iPhone y Android.** Una columna. El plato se centra entre la explicación y los controles, que quedan al alcance del pulgar. Si la altura disponible es insuficiente, dejar la imagen en el flujo normal. Respetar las barras del navegador y las áreas seguras. Ninguna acción depende de pasar el cursor.
- **Movimiento.** Usar scroll nativo y animar posición, escala y opacidad. La entrada ocurre una vez. El desplazamiento controla el trayecto en ambos sentidos. El cambio de porción dura unos 200 ms. Evitar bucles, bloqueo del scroll y vídeo obligatorio. Suspender trabajo fuera de vista.
- **Accesibilidad y carga.** Con movimiento reducido, presentar las etapas en orden, sin parallax ni zoom. Sin JavaScript, mostrar un ejemplo resuelto y enlaces funcionales a ingreso y WhatsApp. Servir la primera foto en tamaño adaptable, reservar su espacio y diferir las variantes. Si la conexión es lenta, actualizar el texto de inmediato y evitar que una foto tardía reemplace la selección actual.

## Oferta y contacto

Repetir **$2.000 CLP al mes** junto a «Pedir acceso por WhatsApp» al inicio y al cierre. Mostrar **Luis Jaramillo Olate · +56 9 4743 6748** en texto seleccionable. Usar el mismo [enlace de WhatsApp](https://wa.me/56947436748?text=Hola%20Luis%2C%20quiero%20usar%20LajjoKalories%20por%20%242.000%20CLP%20al%20mes.%20%C2%BFC%C3%B3mo%20puedo%20comenzar%3F) en ambos lugares.

> Hola Luis, quiero usar LajjoKalories por $2.000 CLP al mes. ¿Cómo puedo comenzar?

El enlace abre un borrador. La persona decide si lo envía. No añadir información de salud, cookies, códigos de invitación ni datos de la demo. Si no abre WhatsApp, ofrecer «Copiar número» con confirmación y dejar el número visible para copiarlo a mano.

Antes de publicar, acordar con Luis cómo se cobra, renueva y cancela el acceso. Por ahora se propone coordinar el alta por WhatsApp y entregar la [invitación privada](identity.md) por separado. La página no cobra, activa ni renueva cuentas.

### Dudas que debe resolver la página

- **¿Tengo que saber de nutrición?** Eliges un objetivo y describes tu rutina. La app te propone una meta que puedes revisar. El peso objetivo es opcional.
- **¿Y si la foto no acierta?** La IA entrega una estimación. Puedes corregir la porción o registrar la comida manualmente. Antes de ofrecer el plan, verificar el proveedor y comunicar las [cuotas](quota.md) vigentes. Hoy el límite técnico es de diez intentos diarios por cuenta, sujeto al presupuesto compartido.
- **¿Las calorías del reloj se suman a mi meta?** El mantenimiento estima lo que gastas en un día habitual. La meta indica cuánto comer según tu objetivo. La actividad del reloj se muestra aparte para evitar contarla dos veces.
- **¿Puedo traer mis datos?** El peso se puede [importar desde CSV o desde una exportación de Apple Salud](imports.md). Para actividad y sueño hay registro manual y un [atajo opcional en iOS](wellness.md). Evitar prometer sincronización automática con cualquier reloj, pérdida localizada de grasa o resultados físicos garantizados.

## Navegación implementada

| Entrada | Resultado esperado |
| --- | --- |
| `/lajjokalories/` sin sesión | Landing compartible en lajjolab.com con «Ingresar» siempre localizable. |
| `/lajjokalories/` con sesión | Portada con «Mi diario». |
| `/lajjokalories/diario`, inicio de la [PWA](../src/app/manifest.ts) | Diario privado o redirección al ingreso si falta sesión. |
| `/lajjokalories/acceso` | Reutilizar [Account](../src/app/account.tsx) para ingreso y activación. Tras autenticar, ir al diario. La beta bloquea las activaciones. Si ya hay sesión, abrir el diario directamente. |
| `/lajjokalories/admin` y API | Conservar autorización, aislamiento por cuenta y rutas. No incluir datos privados en la respuesta pública ni en caché compartida. |
| Desarrollo sin base de datos | La portada se abre en la raíz. El diario en memoria está en `/lajjokalories/diario?demo=1` y se enlaza desde el acceso. |

Mantener el [prefijo de la app](../src/paths.ts) en enlaces, imágenes y redirecciones, sin subdominios. Separar el contenido público del componente interactivo y aislar sus estilos del diario. Probar sesión vencida, cierre y regreso desde WhatsApp. Un fallo del servicio debe ofrecer recuperación sin exponer el diario.

## Etapas y criterios de entrega

1. **Diseño con Impeccable.** Revisar el guion en dos composiciones, móvil y escritorio, con la portada, la pregunta y el cierre. Validar que se entienden precio, beneficio, consentimiento y acceso. Preparar las fotos originales.
2. **Landing funcional.** Integrar rutas, contenido, precio y contacto. Verificar el destinatario y el borrador sin enviar mensajes. Probar ingreso, invitación, cierre y apertura de la PWA.
3. **Movimiento e interacción.** Incorporar las tres porciones, el recorrido del plato y la alternativa estática. Comprobar que volver de una palta entera a media recupera 260 kcal, sin llamadas a visión ni escrituras.
4. **Auditoría y mejoras.** Ejecutar la [revisión experta](#auditoría-uiux-con-impeccable) cuando esté disponible el recorrido completo. Corregir, repetir las pruebas y actualizar [el estado](estado.md) con la evidencia.

Trabajar por etapa en ramas cortas con commits convencionales. En el equipo local, ejecutar de forma secuencial las revisiones, las pruebas y la [compilación con memoria limitada](../README.md#desarrollo-con-poca-memoria).

## Auditoría UI/UX con Impeccable

**Rol** · Especialista sénior en UI/UX, accesibilidad y diseño de interacción móvil. Revisar la landing como una persona nueva que desconoce las calorías y la app como alguien que registra una comida con una mano. La matriz detalla el alcance previsto, incluidas las pruebas físicas todavía pendientes.

| Superficie | Tarea de aceptación |
| --- | --- |
| Promoción | Identificar qué hace la app, cuánto cuesta y cómo contactar. Cambiar la porción, abrir el borrador sin enviarlo y regresar. |
| Acceso y objetivos | Activar una cuenta de prueba, resolver una invitación vencida e iniciar el plan sin introducir kcal, macros ni peso objetivo. Confirmar que se distinguen mantenimiento, ingesta y actividad. |
| Diario | Registrar desde cámara, archivo o texto. Corregir, cancelar y confirmar una sola vez. Probar permiso denegado, imagen incompatible, resultado incierto, cuota agotada y conexión interrumpida. |
| Seguimiento | Registrar peso, revisar duplicados de un CSV de prueba y distinguir días sin medir de valores cero. Revisar cintura, actividad, sueño e informe semanal. Probar la exportación de Apple Salud como entrada en iPhone. |
| Uso recurrente | Consultar desde el computador una comida guardada en el teléfono con la misma cuenta. Verificar que una segunda cuenta no la muestra. Volver con sesión activa, cerrar sesión y recuperar el acceso. Revisar estados vacíos, errores, formularios con teclado abierto, navegación atrás y acciones de administración con cuenta autorizada. |

**Matriz mínima para la landing y la app**

- Web de escritorio en Chrome, Firefox y Safari con teclado y ratón. Revisar tablet a 768 px y escritorio a 1280 y 1440 px.
- Safari en iPhone 11 a 414 × 896 y desde el icono instalado. Chrome en Android a 360 y 412 px. Probar cámara, galería, rotación, zoom, teclado y retorno de WhatsApp en teléfonos físicos. Registrar por separado emulación y pruebas reales.
- Comprobar reflujo a 320 px, texto ampliado al 200 %, foco visible, controles táctiles de al menos 44 × 44 px, contraste AA, VoiceOver y TalkBack. Repetir con movimiento reducido, red lenta e imágenes bloqueadas. Medir carga, saltos de diseño y fluidez del scroll en móvil.

**Método y cierre.** Aplicar `/impeccable critique` para jerarquía, comprensión y esfuerzo. Separar la evaluación visual de la inspección técnica del navegador, una por vez para cuidar la RAM. Ejecutar `/impeccable audit` y puntuar de 0 a 4 accesibilidad, rendimiento, coherencia visual, adaptación a pantallas e integridad de implementación. Informar el total sobre 20 por superficie junto con la evidencia.

Guardar el informe en `docs/auditoria-ui-ux.md` al ejecutar la revisión. Cada hallazgo debe indicar versión, dispositivo, pasos, resultado esperado y observado, impacto, ubicación, captura con datos ficticios, corrección y resultado al repetir la prueba. Resolver P0 (bloqueo) y P1 (dificultad grave o incumplimiento AA) antes de publicar. Priorizar P2 (fricción menor) y P3 (acabado) y documentar toda plataforma pendiente. No dar por validado un equipo físico a partir de una captura emulada.
