# Estado de LajjoKalories

## Integrado en main

- Ruta fija /lajjokalories/ bajo lajjolab.com, PWA, [cuentas por invitación](identity.md), [administración y exportación](management.md).
- Perfil en tres pasos. El usuario elige su objetivo, describe su rutina y confirma la propuesta sin ingresar calorías ni macros. Peso objetivo opcional. Las preferencias de cálculo se guardan junto al perfil. El reparto 20/50/30 y el ejemplo de reducción del 10 % son aproximaciones configurables, no una prescripción.
- [Diario y pesos](records.md), [agua y favoritos](tracking.md), [recetas](recipes.md), [códigos de barras](product.md), [análisis de fotos](vision.md) y [cuotas](quota.md). La IA propone un borrador que se confirma antes de guardar. Incluye descripción por teclado o dictado del dispositivo, lectura de etiquetas y ajuste de porciones.
- Progreso muestra un informe de dos semanas, registros de cintura y composición corporal por dispositivo, y el historial de peso. Perfil ofrece una descarga de recordatorios diarios en formato iCalendar. Ver [progreso y recordatorios](progress.md).
- La comparación de peso incluye dos períodos de siete días. Calcula una media por fecha civil antes de promediar la semana. Los días sin medición se excluyen.
- [Importación de pesajes](imports.md) desde CSV o XML/ZIP de Apple Salud y [seguimiento de actividad y sueño](wellness.md). El reloj no aumenta la meta de ingesta. El atajo necesita configuración en iOS.
- [Despliegue y recuperación](operations.md) con contenedores y respaldo cifrado. [Modelo de amenazas](../THREAT-MODEL.md) pendiente de revisión del propietario.

## Planificado

- [Landing y auditoría UI/UX con Impeccable](landing.md). Recorrido animado de la foto al diario, ejemplo de porciones y acceso por WhatsApp por $2.000 CLP al mes. Implementación y revisión de la landing y la app en escritorio, iPhone y Android pendientes.

## Evidencia local

- 57 pruebas en serie con PostgreSQL 17 desechable, sin omisiones. Pruebas de visión y productos con proveedor simulado.
- Compilación local con un solo proceso de generación de Next.js y límite de memoria de 1500 MiB. La ruta de administración se resuelve por solicitud.
- Chrome a 414 × 896 con datos ilustrativos. Se completó el plan sin ingresar calorías, macros ni peso objetivo. Se comprobó el cambio de meta en el diario.
- Caddy en red aislada. Las rutas ajenas permanecen en el sitio principal. Alta, sesión, cierre y acceso por HTTPS, migraciones, rollback y recuperación local comprobados.

## Pendiente en destino

Validar en iPhone físico la instalación, la cámara, los recordatorios y el atajo. Confirmar confianza del origen compartido, habilitar proveedor con credenciales privadas nuevas y límite externo, configurar contacto OFF, administrador, destinatario del respaldo y publicación. No se ha intervenido la VPS. Sin DATABASE_URL en desarrollo se usa una demo en memoria. No utilizar datos privados en ella.
