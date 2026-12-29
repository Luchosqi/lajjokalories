# Estado del proyecto

## Primera entrega en desarrollo

- Integrados en main el diario de demostración, la persistencia de comidas y peso y el adaptador de visión. Ver [registros](records.md) y [visión](vision.md).
- El módulo de registros pasó pruebas con dos titulares sintéticos en PostgreSQL 17. La visión se probó con respuestas simuladas. Queda verificar la disponibilidad de rutas privadas del proveedor.
- Los controladores HTTP validan sesión, origen y tamaño. Aún falta conectarlos a las rutas de Next.js cuando se integre la rama de identidad por invitación.
- Próxima integración: conectar el diario a las sesiones, reservar cuota por usuario, aplicar respuestas a las estimaciones y confirmar antes de guardar.
- Pendientes: PWA instalable, historial de peso e importación, administración, pruebas en iPhone, respaldos, revisión defensiva y despliegue.

El prototipo usa datos ilustrativos en memoria. No cargar datos privados. No se ha publicado ni conectado a servicios de pago.
