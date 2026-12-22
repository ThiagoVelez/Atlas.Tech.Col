# Seguridad del sitio y controles ISO/IEC 27001:2022

Este documento relaciona los controles del **Anexo A de ISO/IEC 27001:2022** que aplican al sitio web de Atlas Tech Col con lo que está implementado y lo que falta. Es una guía de buenas prácticas alineada con la norma: **el sitio no está certificado en ISO 27001** y no debe anunciarse como tal.

Última revisión: 7 de diciembre de 2026.

## Alcance

| Activo | Dónde vive | Datos que maneja |
|---|---|---|
| Sitio web (React + Vite, estático) | Netlify (`atlastechcol.netlify.app`) | Público |
| Formulario de contacto | Función `/api/contact`: tabla `contact_messages` en Supabase + correo con Resend | Datos personales: nombre, correo, teléfono, mensaje, autorización |
| Código fuente | GitHub `ThiagoVelez/Atlas.Tech.Col` (público) | Público. Nunca secretos |
| Instaladores de apps (CoffeeWorks) | GitHub Releases `ThiagoVelez/CoffeWorks` | Público |
| Backend FastAPI (`backend/`) | Solo en el computador de desarrollo | Mensajes de prueba (`backend/data/`, fuera de Git) |
| Medición de visitas (opcional) | Cloudflare Web Analytics | Agregados, sin cookies |

## Modelo de amenazas (resumen)

| Frontera de confianza | Amenaza principal | Mitigación |
|---|---|---|
| Navegador del visitante ↔ sitio | XSS, inyección de scripts de terceros, clickjacking | CSP estricta sin scripts en línea, `frame-ancestors 'none'`, React escapa la salida, sin `innerHTML`/`eval` |
| Formulario → Netlify Forms | Spam, mensajes enormes, datos sin consentimiento | Campo trampa (honeypot), límite por IP, validación y límites de longitud en el servidor, autorización obligatoria registrada con cada mensaje |
| Registro de cuentas (`/cuenta`) | Cuentas creadas en masa por bots | Captcha ALTCHA (prueba de trabajo, sin terceros) comprobado en la base de datos por el hook "Before User Created" (`supabase/migrations/20260108000000_captcha_registro.sql`), límites de Supabase, verificación en dos pasos |
| Dependencias npm → compilación | Paquete malicioso o vulnerable | Lockfile, `npm ci --ignore-scripts`, `npm audit` y firmas en CI, Dependabot |
| Cuentas (GitHub, Netlify, Gmail) | Robo de cuenta → sitio alterado o datos filtrados | 2FA y revisión de accesos (acción pendiente del responsable) |
| Enlaces de descarga | Instalador alterado | Se descargan solo desde los Releases oficiales en GitHub por HTTPS |

## Controles aplicados

### Controles organizacionales (A.5)

| Control | Qué se hizo | Evidencia |
|---|---|---|
| A.5.1 Políticas de seguridad | Política de seguridad publicada y este documento | `SECURITY.md`, `docs/seguridad-iso27001.md` |
| A.5.9 Inventario de activos | Tabla de alcance de este documento | Sección "Alcance" |
| A.5.10 Uso aceptable de la información | Los datos del formulario se usan solo para responder la solicitud | `/privacidad` |
| A.5.14 Transferencia de información | Todo por HTTPS; HSTS de un año | `vite.config.ts` → `dist/_headers` |
| A.5.19 – A.5.22 Proveedores | Proveedores identificados (Netlify, Google, Cloudflare, GitHub) y declarados al titular | `/privacidad`, sección 3 |
| A.5.24 – A.5.26 Gestión de incidentes | Canal para reportar vulnerabilidades, con plazo de respuesta | `SECURITY.md`, `/.well-known/security.txt` (RFC 9116) |
| A.5.31 Requisitos legales | Ley 1581 de 2012: política de tratamiento, autorización previa y expresa, derechos y plazos (10/15 días hábiles) | `/privacidad`, casilla obligatoria en `/contacto` |
| A.5.33 Protección de registros | Cada mensaje guarda la prueba de autorización (texto, versión de la política, fecha y hora) | Columna `consent_policy_version` y `created_at` de `contact_messages` (Supabase) |
| A.5.34 Privacidad y datos personales | Datos mínimos, retención de 12 meses, sin cookies de seguimiento, fuentes servidas desde el propio sitio (el navegador ya no envía la IP a Google Fonts) | `/privacidad`, `fonts.ts` |

### Controles tecnológicos (A.8)

| Control | Qué se hizo | Evidencia |
|---|---|---|
| A.8.7 Protección contra malware | Instalación de dependencias sin scripts; solo JavaScript del propio sitio | `.npmrc` (`ignore-scripts=true`), CSP `script-src 'self'` |
| A.8.8 Vulnerabilidades técnicas | `npm audit` (0 vulnerabilidades), auditoría semanal en CI y Dependabot para npm, pip y Actions | `.github/workflows/seguridad.yml`, `.github/dependabot.yml` |
| A.8.9 Gestión de la configuración | Cabeceras de seguridad generadas desde una sola fuente para Netlify y la vista previa; versión de Node fijada | `vite.config.ts` (`SECURITY_HEADERS`), `.nvmrc` |
| A.8.12 Prevención de fuga de datos | `.env*`, datos del backend y builds fuera de Git; sin secretos en el historial (revisado) | `.gitignore` |
| A.8.20 – A.8.21 Seguridad de redes y servicios | HTTPS obligatorio, `upgrade-insecure-requests`, aislamiento entre orígenes | Ver tabla de cabeceras |
| A.8.23 Filtrado web | La CSP limita a qué servidores puede conectarse la página | `connect-src` en la CSP |
| A.8.24 Criptografía | TLS gestionado por Netlify; HSTS | `Strict-Transport-Security` |
| A.8.25 – A.8.28 Desarrollo seguro | Validación y límites en el formulario, salida escapada por React, enlaces externos con `noopener noreferrer`, sin `eval`/`innerHTML` | `components/ContactoPage.tsx` |
| A.8.29 Pruebas de seguridad | CI en cada pull request: auditoría, firmas de paquetes, tipos y compilación | `.github/workflows/seguridad.yml` |
| A.8.30 Desarrollo externalizado | Acciones de GitHub fijadas por commit, permisos de solo lectura | `.github/workflows/seguridad.yml` |
| A.8.32 Gestión de cambios | Cambios por rama y pull request antes de llegar a `main` (que Netlify publica) | Historial de PRs |

### Cabeceras HTTP del sitio

| Cabecera | Valor / efecto |
|---|---|
| `Content-Security-Policy` | Solo scripts propios (y Cloudflare si la medición está activa), sin atributos `on…`, sin iframes ni plugins, formularios solo al propio sitio, `upgrade-insecure-requests` |
| `Strict-Transport-Security` | `max-age=31536000; includeSubDomains` |
| `X-Frame-Options` + `frame-ancestors 'none'` | Nadie puede incrustar el sitio (clickjacking) |
| `X-Content-Type-Options` | `nosniff` |
| `Referrer-Policy` | `strict-origin-when-cross-origin` |
| `Permissions-Policy` | Cámara, micrófono, ubicación, pagos, sensores, USB, etc. bloqueados |
| `Cross-Origin-Opener-Policy` | `same-origin` |
| `Cross-Origin-Resource-Policy` | `same-origin` en el código del sitio (`/assets/*`); `cross-origin` solo en `/og-atlas.png`, la imagen pública de vista previa que muestran WhatsApp, Facebook y LinkedIn |
| `Origin-Agent-Cluster` | `?1` |
| `X-Permitted-Cross-Domain-Policies` | `none` |
| `X-XSS-Protection` | `0` (el filtro antiguo se desactiva; la protección real es la CSP) |

Excepción documentada: `style-src 'unsafe-inline'` es necesario porque React y three.js escriben atributos `style`. No permite ejecutar código.

## Acciones pendientes del responsable

Estas no se pueden hacer desde el código; dependen de las cuentas:

1. **Verificación en dos pasos (2FA)** en GitHub, Netlify y la cuenta de Gmail que recibe los mensajes (A.5.17, A.8.5). Es la medida más importante: quien entre a esas cuentas puede cambiar el sitio o leer los mensajes.
2. **Proteger la rama `main` en GitHub** (Settings → Branches): exigir pull request y que pase el check "Seguridad y compilación" antes de fusionar (A.8.32).
3. **Aplicar la retención de 12 meses** (A.5.34): cada mes, borrar en Netlify (Forms → contacto) los mensajes de más de 12 meses sin relación activa. Si alguien pide eliminar sus datos, borrarlos también del correo.
4. **Activar el escaneo de secretos y alertas de Dependabot** en GitHub (Settings → Code security) (A.8.8, A.8.12).
5. **Cuando compres el dominio**: actualizar `SITE_URL` en Netlify y considerar HSTS `preload` solo cuando todos los subdominios usen HTTPS.
6. **Si llega spam al formulario**: activar reCAPTCHA de Netlify (requiere permitir los dominios de Google en la CSP).
7. **Revisión anual** (A.5.35, A.5.36): repasar este documento, la política de privacidad (y su fecha en `content/legal.ts`) y renovar `security.txt` (se renueva solo con cada publicación).

## Riesgos aceptados

| Riesgo | Por qué se acepta |
|---|---|
| El captcha no cubre inicio de sesión ni recuperar contraseña | Supabase solo lo permite con Turnstile/hCaptcha o con un hook de pago. Quedan los límites de intentos de Supabase y la verificación en dos pasos |
| Con el hook activo, un registro sin captcha enviado directo a la API revela si un correo ya tiene cuenta | Supabase solo llama al hook con correos nuevos. Desde la página no se revela |
| El visor 3D descarga la iluminación (HDR) desde `raw.githack.com` | Solo datos, no ejecuta código. Puede eliminarse sirviendo el archivo HDR desde el propio sitio |
| Instaladores sin firma digital (aviso de SmartScreen) | La firma de código tiene costo; se explica al usuario en `/descargas` |
| Netlify Forms no valida en el servidor | Netlify filtra spam; los límites del navegador evitan errores, no ataques. Los mensajes se tratan como texto no confiable |
