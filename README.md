# LajjoKalories

Diario de alimentación y peso en español para móvil. Desarrollo local con Node 22.21 y npm. Ejecutar `npm ci`, `npm run dev` y abrir http://localhost:3000/lajjokalories/. Validar con `npm test`, `npm run typecheck` y `npm run build`. Actualizar el mapa local con `npm run graph` tras instalar graphifyy.

La [portada](docs/landing.md) está en `/lajjokalories/` con o sin sesión. «Ingresar» abre `/lajjokalories/acceso` y el diario privado está en `/lajjokalories/diario`. En beta privada el registro está cerrado. Para probar el diario sin cuenta en desarrollo sin configuración de identidad, abrir http://localhost:3000/lajjokalories/diario?demo=1 y usar solo datos ficticios. Esta opción está deshabilitada en producción.

[Probar el buscador](https://lajjolab.com/lajjokalories/#buscar) · [Datos y licencia del catálogo](docs/product.md) · [Revisión de la portada](docs/revision-portada.md)

## Desarrollo con poca memoria

En Linux con systemd de usuario y cgroups v2, usar `npm run build:light` para limitar la compilación a 1500 MiB y 120 % de un núcleo, sin swap para ese proceso. Next genera páginas con un solo trabajador. Las pruebas se ejecutan de un archivo a la vez. En el equipo local, ejecutar cada tarea por separado y evitar varios agentes o instalaciones simultáneas. Para regenerar el grafo con un solo proceso, usar `GRAPHIFY_MAX_WORKERS=1 npm run graph`.

## Diseño del sistema

Monolito modular. El navegador presenta y confirma borradores. Los adaptadores HTTP validan el cuerpo y obtienen el titular desde la sesión. Los casos de uso coordinan los puertos de persistencia e inferencia. El dominio solo contiene valores y reglas puras. Las dependencias apuntan hacia el dominio. La composición concreta vive en el servidor.

- Identidad gestiona sesiones y altas por invitación. Cada consulta o mutación de registros debe filtrar por titular incluso si recibe un identificador válido.
- Diario guarda fecha civil del usuario, porción, energía y macros confirmados. Mantener el valor histórico cuando cambie un alimento. El peso se registra aparte.
- Visión recibe solo una imagen normalizada con consentimiento. Reservar cuota antes de llamar al proveedor, imponer plazo y validar su respuesta como entrada externa. Las preguntas no escriben en el diario.
- [Importación de pesos](docs/imports.md) desde Apple Salud o CSV con selección local de campos, límites de tamaño y deduplicación por titular y origen.

## Entrega

Ramas cortas por módulo y commits convencionales. Integración local en main tras pruebas. Caddy existente termina HTTPS, solo la aplicación comparte la red web. PostgreSQL permanece en red interna. Antes de publicar se requieren pruebas de aislamiento, migración y restauración, rotación de secretos expuestos, límites de consumo y revisión de seguridad. Nunca incluir datos de salud ni credenciales en logs, fixtures, grafos o Git.

La ruta pública es https://lajjolab.com/lajjokalories/. Anteponer /lajjokalories a los ejemplos de API relativos de la documentación. Ver [operación](docs/operations.md) y [estado](docs/estado.md).
