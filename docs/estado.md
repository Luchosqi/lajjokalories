# Estado de LajjoKalories

## Integrado en main

- Ruta fija /lajjokalories/ bajo lajjolab.com, PWA, [cuentas por invitación](identity.md), [administración y exportación](management.md).
- Perfil en tres pasos. El usuario elige su objetivo, describe su rutina y confirma la propuesta sin ingresar calorías ni macros. Peso objetivo opcional. Las preferencias de cálculo se guardan junto al perfil. El reparto 20/50/30 y el ejemplo de reducción del 10 % son aproximaciones configurables, no una prescripción.
- [Diario y pesos](records.md), [agua y favoritos](tracking.md), [recetas](recipes.md), [códigos de barras](product.md), [análisis de fotos](vision.md) y [cuotas](quota.md). La IA propone un borrador que se confirma antes de guardar. Incluye descripción por teclado o dictado del dispositivo, lectura de etiquetas y ajuste de porciones.
- La comparación de peso incluye dos períodos de siete días. Calcula una media por fecha civil antes de promediar la semana. Los días sin medición se excluyen.
- [Importación de pesajes](imports.md) desde CSV o XML/ZIP de Apple Salud y [seguimiento de actividad y sueño](wellness.md). El reloj no aumenta la meta de ingesta. El atajo necesita configuración en iOS.
- [Despliegue y recuperación](operations.md) con contenedores y respaldo cifrado. [Modelo de amenazas](../THREAT-MODEL.md) pendiente de revisión del propietario.

## Evidencia local

- 54 pruebas con PostgreSQL desechable, sin omisiones. Pruebas de visión y productos con proveedor simulado.
- Chrome a 414 × 896 con datos ilustrativos. Se completó el plan sin ingresar calorías, macros ni peso objetivo. Se comprobó el cambio de meta en el diario.
- Caddy en red aislada. Las rutas ajenas permanecen en el sitio principal. Alta, sesión, cierre y acceso por HTTPS, migraciones, rollback y recuperación local comprobados.

## Pendiente en destino

Validar en iPhone físico la instalación, la cámara y el atajo. Confirmar confianza del origen compartido, habilitar proveedor con credenciales privadas nuevas y límite externo, configurar contacto OFF, administrador, destinatario del respaldo y publicación. No se ha intervenido la VPS. Sin DATABASE_URL en desarrollo se usa una demo en memoria. No utilizar datos privados en ella.
