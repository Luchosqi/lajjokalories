# Revisión de la portada y del primer registro

30 de diciembre de 2026 · Código revisado entre `01d04f5` y `cfb71c1` · Impeccable 4.12.1 y navegador de Orca.

**Resultado.** La portada y el primer registro funcionan en el entorno local probado. El recorrido completo en Safari y Chrome móviles sigue pendiente. Un especialista en UI/UX revisó las capturas de forma independiente antes del análisis técnico. Su evaluación inicial de la portada fue 24/32 en las ocho heurísticas aplicables. La evaluación siguiente cubre los cambios posteriores.

| Dimensión de Impeccable | Portada | Acceso y diario | Evidencia y límites |
| --- | ---: | ---: | --- |
| Accesibilidad | 3/4 | 3/4 | Foco visible, enlaces descriptivos y botones seleccionables. Se ampliaron áreas táctiles. Falta probar lectores de pantalla. |
| Rendimiento | 3/4 | 2/4 | WebP de 544 y 1088 px según pantalla, animación ligada al scroll y simulación sin API. Faltan mediciones de uso prolongado en teléfonos. |
| Coherencia visual | 4/4 | 3/4 | La portada conserva la llama, Manrope, grafito y lima. El diario aún mezcla reglas globales y estilos en línea. |
| Adaptación | 3/4 | 3/4 | Capturas y mediciones de ancho. Se corrigieron la pérdida de contexto de la porción y los controles pequeños. Pendiente validar teclado y barras móviles reales. |
| Integridad de implementación | 4/4 | 3/4 | Escáner y portada usan la misma estimación. Se comprobó el recorrido desde el alta hasta el cierre de sesión. La IA real quedó fuera de la prueba. |
| **Total técnico estimado** | **17/20** | **14/20** | Valoración de la revisión manual con la rúbrica. El detector automático no asigna estas notas. |

## Hallazgos y segunda revisión

No aparecieron bloqueos P0 ni problemas graves P1 en los flujos comprobados. Se corrigieron cuatro P2 y un P3.

| Prioridad y lugar | Cómo reproducir y efecto | Cambio verificado |
| --- | --- | --- |
| P2 · [Demo](../src/app/landing/story.tsx) | En 360 × 800, saltar al ejemplo. La foto quedaba unos 417 px por encima de la pantalla. La carga diferida de la miniatura podía dejarla vacía al volver a media palta. | La miniatura comparte el recurso de la portada y aparece junto al selector. Al elegir un cuarto, una entera y media se cargaron ambas imágenes de cada porción y aparecieron 205, 370 y 260 kcal. |
| P2 · [Oferta](../src/app/landing/landing.tsx) | En la primera pantalla no quedaba claro que se necesitaba una invitación ni quién recibía el mensaje. | Se identifica a Luis y se anticipa el borrador. Se verificaron ambos enlaces, número y mensaje sin enviar nada. |
| P2 · [Informe de ejemplo](../src/app/landing/landing.tsx) | Las siete barras no permitían leer la ingesta ni compararla con la meta. | Valores por día, promedio de 1850 kcal y meta ilustrativa de 1900 kcal. |
| P2 · [Diario](../src/app/style.css) | A 320 px, botones de calendario de 38 px, desplegables de 43 px y edición de 32 px de alto. | Tras ajustar el espacio y redistribuir acciones, el diario con una comida no mostró desborde ni controles visibles inferiores a 44 × 44 px en la medición de botones, enlaces y desplegables. |
| P3 · [Cabecera](../src/app/landing/landing.module.css) | A 1360 px los extremos de la navegación rozaban el fondo heredado del diario. | Se eliminó el fondo heredado y se comprobó la separación de enlaces en escritorio. |

## Pruebas realizadas

- Se revisaron capturas de escritorio y móvil en Chromium, entre 320 y 1360 px. Sobre el servidor local de producción, `impeccable detect` devolvió una lista vacía a 320 × 720, 414 × 896 y 1360 × 840 para la portada. Las capturas locales finales están en `private/landing/`, fuera de Git.
- Se verificó que la simulación no solicitara la API, que la selección se reflejara en el diario de ejemplo y que los cambios de porción no se acumularan.
- En desarrollo con PostgreSQL 17 desechable se activó una cuenta ficticia por invitación. Se completó el plan sin indicar calorías, macros ni peso objetivo. El diario separó mantenimiento, meta y reloj. Se abrió el registro de foto y se guardó una comida manual. Entrar a `/lajjokalories/acceso` con sesión redirigió al diario con la comida guardada. Al salir se mostró la portada.
- Se abrieron Progreso y Perfil a 320 px sin desborde horizontal. La prueba no cubrió todos sus formularios. En producción local sin identidad configurada, el enlace de demo no abrió el diario y el acceso mostró su estado de indisponibilidad.
- Pasaron 61 pruebas en serie, la comprobación de tipos y la compilación con memoria limitada.

## Antes de publicar

Completar la [matriz de pruebas](landing.md#auditoría-uiux-con-impeccable) en Safari de iPhone, Chrome de Android y navegadores de escritorio adicionales. Priorizar selección y permisos de cámara, regreso desde WhatsApp, instalación, zoom, movimiento reducido, VoiceOver, TalkBack y cambio de dispositivo. Repetir con red lenta, fallo de imagen, cuota agotada y una invitación vencida. Verificar la disponibilidad real del proveedor antes de ofrecer el servicio.
