# Estado del proyecto

## Primera entrega en desarrollo

- Integrados en main el diario de demostración, la persistencia de comidas y peso y el adaptador de visión. Ver [registros](records.md) y [visión](vision.md).
- El módulo de registros pasó pruebas con dos titulares sintéticos en PostgreSQL 17. La visión se probó con respuestas simuladas. Queda verificar la disponibilidad de rutas privadas del proveedor.
- [Cuentas por invitación](identity.md), sesiones y rutas de comidas y peso integradas. El diario usa la sesión y guarda las comidas en PostgreSQL con configuración completa.
- La suite de integración pasó 19 pruebas sin omisiones con PostgreSQL 16 desechable. Ejecutar `bash scripts/test-postgres.sh` con Docker. Se verificó que una segunda sesión no puede leer el peso ni listar o eliminar comidas ajenas.
- Cámara, galería, vista previa, consentimiento y ajustes locales por respuesta integrados en la interfaz. El flujo de demostración se verificó en Orca. La carga real requiere la ruta de visión con cuotas.
- Manifiesto e iconos de instalación generados. Compilación de producción y 20 pruebas con PostgreSQL 16 correctas.
- Siguiente ronda de Orca: cuotas y consumo, importación de peso, perfil y hábitos, operación en Docker.
- Calculadora local de mantenimiento y sueño por edad. La ingesta de definición al 90 % es un escenario opcional y no una prescripción. Lectura manual de actividad separada. Falta integrar perfil persistente y datos reales del reloj.
- Pendientes: historial de peso e importación, administración, pruebas en iPhone, respaldos, revisión defensiva y despliegue.

En desarrollo sin DATABASE_URL se muestra una demostración en memoria. Las metas nutricionales siguen siendo ilustrativas. No cargar datos privados. No se ha publicado ni conectado a servicios de pago.
