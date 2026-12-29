# Threat model: LajjoKalories
<!-- threat-model-format: 1 -->

## System
Borrador para revisión del propietario, siguiendo el formato de Cloudflare security-audit.
PWA multiusuario, Next.js y PostgreSQL en Docker detrás de Caddy bajo /lajjokalories/.
Los scripts de prueba usan datos sintéticos y no se publican en la imagen de ejecución.
Se asume que el operador controla todas las aplicaciones, scripts y service workers de lajjolab.com y que solo proxies de confianza alcanzan el servicio. Verificar antes de publicar. El prefijo de una cookie no separa orígenes de navegador.

## Principals
- P1 Visitante sin sesión. Controls: solicitudes públicas. Trusted for: nada.
- P2 Titular autenticado. Controls: registros y archivos propios. Trusted for: sus datos privados.
- P3 Administrador. Controls: invitaciones y presupuesto. Trusted for: gestión de acceso y lectura de agregados.
- P4 Atajo del iPhone. Controls: resúmenes de actividad. Trusted for: escritura limitada a una cuenta.
- P5 Proveedor externo. Controls: respuestas de visión o productos. Trusted for: ningún cambio directo del diario.

## Assets
- A1 Sesiones, invitaciones, credenciales de sincronización y claves de servidor.
- A2 Fotos, datos de salud, objetivos y exportaciones.
- A3 Presupuesto de IA y disponibilidad de la VPS compartida.

## Wanted
- W1 Mantener la privacidad entre cuentas y la revocación de acceso. Where: S1, S2. Why: datos sensibles.
- W2 Evitar consumo involuntario. Where: S3. Why: saldo compartido y limitado.

## Not wanted
- N1 Datos reales en ensayos locales. Reason: privacidad. Source: README.md.

## Validation
- V1 Verificar el contrato por cuenta con datos sintéticos mediante bash scripts/test-postgres.sh.
- V2 Verificar distribución, HTTPS y restauración con scripts/ops/smoke.sh en una máquina local aislada y sin publicar puertos.

## Surfaces
### S1 Sesión y datos
- paths: `src/server/identity/**`, `src/server/http/**`, `src/server/records/**`, `src/server/management/**`, `src/server/tracking/**`, `src/server/recipes/**`
- reached by: P1, P2, P3
- input: peticiones de cuenta y diario
- invariants:
  - I1 La identidad procede de la sesión. Enforced: `src/server/identity/index.ts` getUserId y `src/server/http/private.ts` privateHandler.
  - I2 La ruta pública conserva el prefijo y la IP proviene de Caddy. Enforced: `deploy/lajjokalories.caddy` y `src/paths.ts`.

### S2 Importación y sincronización
- paths: `src/domain/imports/**`, `src/server/imports/**`, `src/server/wellness/**`
- reached by: P2, P4
- input: CSV, XML o ZIP locales y resúmenes diarios
- invariants:
  - I3 El archivo original permanece en el dispositivo. Enforced: `src/app/weights.tsx` y `src/domain/imports/index.ts`.
  - I4 La credencial del atajo solo permite escribir actividad. Enforced: `src/app/api/wellness/sync/route.ts`.

### S3 Proveedores
- paths: `src/server/quota/**`, `src/server/vision/**`, `src/server/products/**`
- reached by: P2, P5
- input: foto consentida, código del producto y respuestas de terceros
- invariants:
  - I5 Reservar cuota antes de enviar la foto y validar la respuesta antes de presentarla. Enforced: `src/server/quota/http.ts` y `src/server/vision/index.ts`.
  - I6 Solo el usuario confirma el borrador. Enforced: `src/app/scan.tsx` y `src/app/diary.tsx`.

## Owner review
Confirmar confianza del origen compartido, configuración de proveedores y destinatario de respaldos. La reserva por análisis no garantiza un límite financiero externo. Aplicar también un tope en el proveedor. Este borrador no acredita una auditoría completa.
