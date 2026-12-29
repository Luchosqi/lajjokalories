# Progreso y recordatorios

## Informe por cuenta

La ruta GET /lajjokalories/api/reports?end=2026-01-01 incluye los 14 días civiles hasta la fecha indicada. Los primeros siete son el período anterior. Los últimos siete incluyen el día de cierre. La media de cada métrica se calcula solo sobre fechas con datos de esa métrica. Un cero explícito cuenta. Un registro parcial del día puede cambiar el promedio.

## Mediciones

Aplicar la migración 009 después de las anteriores. GET y POST /lajjokalories/api/composition consultan y crean mediciones. DELETE acepta un id en la consulta y solo elimina una medición del titular. La fuente es el nombre del instrumento o lugar. Se exige al menos una medida entre cintura en cm, grasa corporal en porcentaje, músculo en kg y nivel de grasa visceral. Los resultados del equipo se transcriben sin recalcularlos. La comparación de cintura usa la misma fuente en fechas distintas. La exportación JSON incluye las mediciones.

## Recordatorios locales

En Perfil, elegir Recordatorios diarios y marcar una o más horas. Descargar el archivo .ics e importarlo en una aplicación compatible. La repetición es diaria en hora local flotante. El archivo incluye el tipo de recordatorio, sin datos nutricionales, mediciones ni identificadores de cuenta. Cada evento tiene un aviso al inicio. La aplicación de calendario controla la importación y las notificaciones. Editar o borrar los eventos allí. Descargar varias veces puede duplicar eventos en algunos calendarios. Pendiente de comprobar en iPhone físico.
