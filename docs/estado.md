# Estado de LajjoKalories

## Integrado en main

- El [buscador](product.md) incluye 8.767 productos envasados y 102 alimentos básicos. El diario permite elegir porción y guardar. La [portada](revision-portada.md) incluye una prueba sin cuenta, el saldo diario y el promedio semanal.

- Ruta fija /lajjokalories/ bajo lajjolab.com, PWA, [cuentas por invitación](identity.md), [administración y exportación](management.md).
- Perfil en tres pasos. El usuario elige su objetivo, describe su rutina y confirma la propuesta sin ingresar calorías ni macros. Peso objetivo opcional. Las preferencias de cálculo se guardan junto al perfil. El reparto 20/50/30 y el ejemplo de reducción del 10 % son aproximaciones configurables, no una prescripción.
- [Diario y pesos](records.md), [agua y favoritos](tracking.md), [recetas](recipes.md), [códigos de barras](product.md), [análisis de fotos](vision.md) y [cuotas](quota.md). La IA propone un borrador que se confirma antes de guardar. Incluye descripción por teclado o dictado del dispositivo, lectura de etiquetas y ajuste de porciones.
- Progreso muestra un informe de dos semanas, registros de cintura y composición corporal por dispositivo, y el historial de peso. Perfil ofrece una descarga de recordatorios diarios en formato iCalendar. Ver [progreso y recordatorios](progress.md).
- La comparación de peso incluye dos períodos de siete días. Calcula una media por fecha civil antes de promediar la semana. Los días sin medición se excluyen.
- [Importación de pesajes](imports.md) desde CSV o XML/ZIP de Apple Salud y [seguimiento de actividad y sueño](wellness.md). El reloj no aumenta la meta de ingesta. El atajo necesita configuración en iOS.
- [Despliegue y recuperación](operations.md) con contenedores y respaldo cifrado. [Modelo de amenazas](../THREAT-MODEL.md) pendiente de revisión del propietario.
- [Portada animada](landing.md) con simulación de porciones y contacto por WhatsApp. La portada es pública. Al ingresar, la sesión abre el diario en `/lajjokalories/diario`. La portada ofrece «Mi diario» a quien ya inició sesión. El cobro y la renovación quedan fuera de la app.

## Beta privada en la VPS

El 30 de diciembre de 2026 se desplegó la beta inicial de `6e5a9b4` y se actualizó la navegación a `5b95649` en [lajjolab.com/lajjokalories/](https://lajjolab.com/lajjokalories/). Se configuraron una cuenta administradora y dos de prueba. El registro y la emisión de invitaciones están deshabilitados. Se verificó por HTTPS el acceso al diario y al perfil de las tres, la restricción de administración, la revocación de sesión y la respuesta 401 al leer el diario sin sesión. La prueba de visión con una imagen sintética detectó comida y devolvió una pregunta.

Se verificaron las nueve migraciones y la restauración de un respaldo cifrado con los tres usuarios en PostgreSQL 16 aislado. Ver [operación de la beta](operations.md#beta-privada).

## Evidencia local

- 66 pruebas en serie con PostgreSQL 16 desechable, sin omisiones. Pruebas de visión y productos con proveedor simulado.
- [Revisión UI/UX con Impeccable](auditoria-ui-ux.md). Portada en escritorio y móvil emulado, alta con invitación, plan, registro de una comida, persistencia y cierre de sesión con una cuenta de prueba.
- Compilación local con un solo proceso de generación de Next.js y límite de memoria de 1500 MiB. La ruta de administración se resuelve por solicitud.
- Chrome a 414 × 896 con datos ilustrativos. Se completó el plan sin ingresar calorías, macros ni peso objetivo. Se comprobó el cambio de meta en el diario.
- Caddy en red aislada. Las rutas ajenas permanecen en el sitio principal. Alta, sesión, cierre y acceso por HTTPS, migraciones, rollback y recuperación local comprobados.

## Pendiente en destino

Validar en iPhone y Android físicos la instalación, la cámara y los recordatorios. Probar el atajo en iOS. Revisar preferencias de retención del proveedor antes de usar fotos personales. Antes de admitir clientes, revisar la seguridad del origen compartido, las credenciales, la vuelta desde WhatsApp y las condiciones de pago, renovación y baja. En desarrollo sin configuración de identidad, la demo en memoria se abre con `/lajjokalories/diario?demo=1`. No utilizar datos privados en ella.
