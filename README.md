<div align="center">
<img width="1200" height="475" alt="GHBanner" src="https://github.com/user-attachments/assets/0aa67016-6eaf-458a-adb2-6e31a0763ed6" />
</div>

# Atlas Tech Col - Plataforma Web y Backend Seguro en Python

Plataforma empresarial de ingeniería de software, arquitectura cloud y soluciones digitales seguras desarrollada para Atlas Tech Col (La Unión, Valle del Cauca, Colombia). Contacto oficial: `atlastechcol@gmail.com`.

## Arquitectura del Proyecto

- **Frontend:** React 19 + TypeScript + Vite + Tailwind CSS + Lucide Icons + Three.js / React Three Fiber.
- **Sistema de Diseño:** Tema Blanco & Animado (Stitch Design System), paleta esmeralda (`#00d26a`, `#059669`, `#ecfdf5`), tipografías `Space Grotesk` (encabezados) y `Plus Jakarta Sans` (cuerpo), cuadrícula animada interactiva (`light-tech-grid`, `light-dot-grid`) y sombras flotantes suaves.
- **Backend:** Python 3.12 + FastAPI + Uvicorn + Pydantic v2.
- **Seguridad:** Basada en estándares OWASP Top 10 e ISO/IEC 27001.

---

## Sistema de Seguridad Implementado

1. **Encabezados HTTP de Seguridad (OWASP):**
   - `Content-Security-Policy (CSP)` estricto.
   - `X-Content-Type-Options: nosniff` (mitigación de MIME-sniffing).
   - `X-Frame-Options: DENY` (prevención de Clickjacking).
   - `X-XSS-Protection: 1; mode=block`.
   - `Strict-Transport-Security (HSTS)` (conexión segura obligatoria).
   - `Referrer-Policy: strict-origin-when-cross-origin`.
   - `Permissions-Policy` (deshabilita acceso indebido a cámara, micrófono y geolocalización).

2. **Control de Tasa (Rate Limiting):**
   - Algoritmo de ventana deslizante por dirección IP para prevenir ataques de Denegación de Servicio (DoS) y fuerza bruta.
   - Límite global: 120 peticiones/minuto por IP.
   - Límite sensible (autenticación): 10 peticiones/minuto por IP.
   - Retorna código HTTP `429 Too Many Requests` con encabezados `Retry-After`.

3. **Autenticación y Autorización (RBAC):**
   - Hashing de contraseñas con `PBKDF2-HMAC-SHA256` (600,000 iteraciones y sal criptográfica de 32 bytes).
   - Tokens de sesión `JWT (JSON Web Tokens)` firmados con algoritmo HS256 y expiración temporal.
   - Comparación criptográfica en tiempo constante (`hmac.compare_digest`) para prevenir ataques de temporización.

4. **Sanitización y Validación de Entrada:**
   - Modelos Pydantic con validación de expresiones regulares para correos y contraseñas seguras.
   - Sanitización y escape de código HTML en formularios para evitar inyecciones XSS.

5. **Aislamiento de Errores y Registro de Auditoría:**
   - Manejadores de error genéricos sin fuga de trazas internas ni stack traces.
   - Registro estructurado de auditoría para cada petición HTTP.

---

## Endpoints de la API

| Método | Endpoint | Descripción | Acceso |
|---|---|---|---|
| `GET` | `/api/health` | Estado del servicio y parámetros de seguridad activos | Público |
| `POST` | `/api/v1/auth/register` | Registro de usuario con validación estricta de contraseña | Público |
| `POST` | `/api/v1/auth/login` | Inicio de sesión seguro y generación de token JWT | Público (Rate limited) |
| `GET` | `/api/v1/auth/me` | Consulta de perfil del usuario en sesión | Requiere Bearer Token |
| `POST` | `/api/v1/contact` | Envío, sanitización, persistencia atómica en disco y despacho de mensajes | Público (Rate limited) |
| `GET` | `/api/v1/contact/messages?pagina=1&por_pagina=20` | Consulta paginada de mensajes (máx. 100 por página) para auditoría interna | Requiere Rol Administrador (RBAC) |
| `GET` | `/api/v1/contact/smtp-status` | Verificación higienizada de conectividad y estado del despacho SMTP | Requiere Rol Administrador (RBAC) |
| `GET` | `/docs` | Documentación interactiva Swagger / OpenAPI | Desarrollador |

---

## Requisitos Previos

- **Node.js:** Versión 18 o superior.
- **Python:** Versión 3.10 o superior (con `pip`).

---

## Ejecución Local

1. Instalar dependencias de Node.js:
   ```bash
   npm install
   ```

2. Instalar dependencias de Python (si no están instaladas):
   ```bash
   pip install -r backend/requirements.txt
   ```

3. Configurar variables de entorno:
   Copiar `.env.example` a `.env.local` y definir claves seguras:
   ```bash
   cp .env.example .env.local
   ```

4. Iniciar Frontend y Backend simultáneamente:
   ```bash
   npm run dev
   ```

- **Frontend:** http://localhost:3000
- **Backend API:** http://127.0.0.1:3001
- **Documentación Swagger:** http://127.0.0.1:3001/docs

---

## Pruebas Adversariales y Auditoría de Seguridad

El proyecto incluye una suite automatizada de pruebas dinámicas adversariales, fuzzing y verificación de invariantes según ISO/IEC 29119 y OWASP Top 10 (`tests/test_adversarial.py`):

```bash
python tests/test_adversarial.py
```

Cobertura de la suite adversarial:
- Protección contra inyección CRLF / SMTP Splitting en encabezados.
- Fuzzing de XSS almacenado y reflejado en entradas.
- Validación de límites de búfer y payloads gigantes (>50 KB).
- Manipulación de tokens JWT (algoritmo 'none', expiración, firmas falsas).
- Erradicación de credenciales hardcodeadas en código fuente.
- Mitigación de canales laterales de temporización (timing attack defense).
- Persistencia atómica y prevención de condiciones de carrera (TOCTOU).
- Efectividad del limitador de tasa (Rate Limiting) y cabeceras HTTP 429.
- Control de acceso RBAC en endpoints sensibles de mensajes de clientes.

---

- **Página Principal (Portal & Eventos):** `http://localhost:3000/` (Diseño Stitch: Hero con video interactivo preservado, métricas cloud, tarjetas de acceso a portales, CTA con glow y eventos tech en Colombia).
- **Centro de Servicios y Herramientas:** `http://localhost:3000/servicios` (Catálogo con 6 herramientas interactivas: Química 3D, AgroTech 360, CPU Scheduler, ETL de Datos, Admin Empresas y Calculadora Científica).
- **Nosotros, Misión, Visión & Expansión:** `http://localhost:3000/nosotros` (Misión, Visión, Hoja de Ruta de 3 fases y selector interactivo de 6 ciudades meta con fichas técnicas).
- **Centro de Contacto & Solicitudes:** `http://localhost:3000/contacto` (Formulario seguro con emisión de tickets, validación y canales oficiales).
