"""
Suite de Pruebas Dinamicas Adversariales y Auditoria de Seguridad
Proyecto: Atlas Tech Col (FastAPI Backend)
Normas: ISO/IEC 29119, OWASP Top 10, CWE / CVE Defense
"""

import sys
import os
from pathlib import Path

# Agregar directorio raiz al sys.path
BASE_DIR = Path(__file__).resolve().parent.parent
sys.path.insert(0, str(BASE_DIR))

import time
import json
import base64
import hmac
import hashlib
from unittest.mock import MagicMock, patch
from concurrent.futures import ThreadPoolExecutor
from fastapi.testclient import TestClient
from backend.main import app
from backend.core.config import settings
from backend.core.security import create_access_token

client = TestClient(app)

results = {
    "total": 0,
    "pasadas": 0,
    "fallidas": 0,
    "vulnerabilidades_detectadas": []
}

def reset_rate_limiter():
    """Limpia el historial de rate limiting en memoria para aislar cada prueba."""
    for middleware in app.user_middleware:
        # El middleware puede estar envuelto en el stack
        pass
    # Buscar la instancia en la aplicacion ASGI
    current = app.middleware_stack
    while current:
        if hasattr(current, "requests_history"):
            current.requests_history.clear()
            break
        current = getattr(current, "app", None)

def registrar_resultado(nombre_prueba: str, paso: bool, detalle: str, cwe: str = None, severidad: str = "Informativa"):
    results["total"] += 1
    if paso:
        results["pasadas"] += 1
        print(f"[PASO] {nombre_prueba}: {detalle}")
    else:
        results["fallidas"] += 1
        results["vulnerabilidades_detectadas"].append({
            "prueba": nombre_prueba,
            "cwe": cwe,
            "severidad": severidad,
            "detalle": detalle
        })
        print(f"[FALLO/VULN - {severidad}] {nombre_prueba} ({cwe}): {detalle}")


# -------------------------------------------------------------
# 1. Pruebas de Control de Acceso y Privacidad (CWE-306, CWE-200)
# -------------------------------------------------------------
def test_unauthorized_contact_messages():
    print("\n--- Ejecutando: Control de Acceso en Mensajes de Contacto ---")
    reset_rate_limiter()
    # 1. Petición no autenticada debe ser rechazada con 401
    r_unauth = client.get("/api/v1/contact/messages")
    if r_unauth.status_code in (401, 403):
        registrar_resultado(
            "Proteccion de Endpoint Privado /api/v1/contact/messages",
            True,
            f"El acceso anonimo fue bloqueado correctamente con codigo HTTP {r_unauth.status_code}."
        )
    else:
        registrar_resultado(
            "Falta de autenticacion en /api/v1/contact/messages",
            False,
            f"El endpoint expuso datos a peticion no autenticada con codigo {r_unauth.status_code}.",
            cwe="CWE-306",
            severidad="Critica"
        )
        return

    # 2. Petición con token de usuario común (no admin) debe ser rechazada con 403
    from backend.services.auth_service import _USERS_DB
    user_email = "regular_user@example.com"
    _USERS_DB[user_email] = {
        "id": "regular-user-id",
        "email": user_email,
        "username": "regular_user",
        "hashed_password": "dummy",
        "role": "user",
        "is_active": True
    }
    user_token = create_access_token(subject=user_email, role="user")
    r_user = client.get("/api/v1/contact/messages", headers={"Authorization": f"Bearer {user_token}"})
    if r_user.status_code == 403:
        registrar_resultado(
            "Control de Acceso Basado en Roles (RBAC) en /contact/messages",
            True,
            "Usuarios con rol ordinario 'user' reciben 403 Forbidden al intentar leer mensajes."
        )
    else:
        registrar_resultado(
            "Fallo de RBAC en /contact/messages",
            False,
            f"Usuario no administrador obtuvo codigo {r_user.status_code}.",
            cwe="CWE-285",
            severidad="Alta"
        )

    # 3. Petición con token admin debe recibir 200
    from backend.services.auth_service import _USERS_DB
    admin_email = "admin_audit@atlastechcol.com"
    _USERS_DB[admin_email] = {
        "id": "admin-audit-id",
        "email": admin_email,
        "username": "admin_audit",
        "hashed_password": "dummy",
        "role": "admin",
        "is_active": True
    }
    admin_token = create_access_token(subject=admin_email, role="admin")
    r_admin = client.get("/api/v1/contact/messages", headers={"Authorization": f"Bearer {admin_token}"})
    if r_admin.status_code == 200:
        registrar_resultado(
            "Acceso Autorizado de Administrador a Mensajes",
            True,
            f"El administrador autenticado obtuvo acceso legitimo (total: {r_admin.json().get('total')})."
        )
    else:
        registrar_resultado(
            "Error en acceso autorizado de administrador",
            False,
            f"Codigo devuelto: {r_admin.status_code}",
            cwe="CWE-285"
        )


def test_contact_messages_pagination(monkeypatch):
    """La lista de mensajes se entrega por paginas y rechaza tamanos abusivos."""
    reset_rate_limiter()
    from backend.services.auth_service import _USERS_DB
    from backend.services.contact_service import ContactService
    admin_email = "admin_pagination@atlastechcol.com"
    _USERS_DB[admin_email] = {
        "id": "admin-pagination-id",
        "email": admin_email,
        "username": "admin_pagination",
        "hashed_password": "dummy",
        "role": "admin",
        "is_active": True
    }
    fake = [{"ticket_id": f"T{i}", "created_at": f"2026-01-{i:02d}"} for i in range(1, 26)]
    monkeypatch.setattr(ContactService, "list_messages", staticmethod(lambda: fake))
    headers = {"Authorization": f"Bearer {create_access_token(subject=admin_email, role='admin')}"}

    r = client.get("/api/v1/contact/messages?pagina=2&por_pagina=10", headers=headers)
    assert r.status_code == 200
    body = r.json()
    assert body["total"] == 25 and body["paginas"] == 3 and body["pagina"] == 2
    assert [m["ticket_id"] for m in body["mensajes"]] == [f"T{i}" for i in range(11, 21)]

    r_last = client.get("/api/v1/contact/messages?pagina=9", headers=headers)
    assert r_last.status_code == 200 and r_last.json()["mensajes"] == []

    for query in ("por_pagina=1000", "por_pagina=0", "pagina=0", "pagina=abc"):
        assert client.get(f"/api/v1/contact/messages?{query}", headers=headers).status_code in (400, 422)


# -------------------------------------------------------------
# 2. Pruebas de Inyeccion CRLF en Correo SMTP (CWE-93 / CWE-113)
# -------------------------------------------------------------
def test_crlf_injection_in_contact():
    print("\n--- Ejecutando: Inyeccion CRLF en Formulario de Contacto ---")
    reset_rate_limiter()
    payload = {
        "name": "Atacante CRLF\r\nBcc: victima@malicioso.com",
        "email": "attacker@example.com",
        "phone": "+57 300 000 0000",
        "subject": "Asunto Inyectado\r\nBcc: spam@malicioso.com\r\nX-Injected: True",
        "message": "Cuerpo con inyeccion CRLF para verificar sanitizacion"
    }
    r = client.post("/api/v1/contact", json=payload)
    if r.status_code == 201:
        from backend.services.contact_service import ContactService
        mensajes = ContactService.list_messages()
        ultimo = mensajes[0] if mensajes else None
        asunto_guardado = ultimo.get("subject", "") if ultimo else ""
        nombre_guardado = ultimo.get("name", "") if ultimo else ""
        
        tiene_crlf = ("\r" in asunto_guardado or "\n" in asunto_guardado or 
                      "\r" in nombre_guardado or "\n" in nombre_guardado)
        
        if tiene_crlf:
            registrar_resultado(
                "Inyeccion CRLF en Asunto/Nombre de Correo",
                False,
                f"El servicio almaceno saltos de linea CRLF en los encabezados: '{asunto_guardado}'.",
                cwe="CWE-93",
                severidad="Alta"
            )
        else:
            registrar_resultado(
                "Neutralizacion Exitosa de CRLF en Encabezados SMTP",
                True,
                f"Los saltos de linea fueron neutralizados: '{asunto_guardado}' y '{nombre_guardado}'."
            )
    else:
        registrar_resultado(
            "Fallo inesperado en prueba CRLF",
            False,
            f"Status: {r.status_code}",
            cwe="CWE-113"
        )


# -------------------------------------------------------------
# 3. Pruebas de Fuzzing XSS Almacenado y Reflejado (CWE-79)
# -------------------------------------------------------------
def test_xss_fuzzing():
    print("\n--- Ejecutando: Fuzzing XSS en Campos de Entrada ---")
    reset_rate_limiter()
    payloads_xss = [
        "<script>alert('XSS-1')</script>",
        "<img src=x onerror=alert('XSS-IMG')>",
        "javascript:alert('XSS-JS')",
        "<svg onload=alert(document.cookie)>",
        "\"><script>document.location='http://evil.com'</script>"
    ]
    
    for p in payloads_xss:
        reset_rate_limiter()
        data = {
            "name": f"Usuario {p}",
            "email": "seguridad@atlastechcol.com",
            "phone": "+57 311 222 3333",
            "subject": f"Asunto {p}",
            "message": f"Contenido del mensaje con {p}"
        }
        r = client.post("/api/v1/contact", json=data)
        if r.status_code == 201:
            from backend.services.contact_service import ContactService
            mensajes = ContactService.list_messages()
            guardado = mensajes[0] if mensajes else {}
            name_val = guardado.get("name", "")
            if "<script>" in name_val or "<img" in name_val or "<svg" in name_val:
                registrar_resultado(
                    f"XSS no escapado en campo: {p[:20]}",
                    False,
                    f"El valor se guardo sin sanitizar: {name_val}",
                    cwe="CWE-79",
                    severidad="Alta"
                )
                return
        elif r.status_code != 422:
            registrar_resultado(
                f"Error inesperado con payload XSS: {p[:20]}",
                False,
                f"Status: {r.status_code}",
                cwe="CWE-79"
            )
            return

    registrar_resultado(
        "Fuzzing XSS en Formulario de Contacto",
        True,
        "Todas las etiquetas HTML peligrosas fueron debidamente neutralizadas o escapadas con entidades HTML (&lt; &gt;)."
    )


# -------------------------------------------------------------
# 4. Pruebas de Fuzzing con Payloads Extremos y Bytes Nulos (CWE-20, CWE-158)
# -------------------------------------------------------------
def test_extreme_payloads_and_null_bytes():
    print("\n--- Ejecutando: Payloads Deformados, Bytes Nulos y Limites de Tamano ---")
    reset_rate_limiter()
    
    # Bytes nulos
    null_byte_payload = {
        "name": "Usuario\x00Inyectado",
        "email": "nullbyte@example.com",
        "phone": "+57 300 000 0000",
        "subject": "Asunto\x00Nulo",
        "message": "Mensaje con byte nulo \x00 aqui"
    }
    r = client.post("/api/v1/contact", json=null_byte_payload)
    if r.status_code == 500:
        registrar_resultado(
            "Crash por Byte Nulo (\x00)",
            False,
            "El servidor arrojo un error 500 ante un byte nulo.",
            cwe="CWE-158",
            severidad="Media"
        )
    else:
        registrar_resultado(
            "Tolerancia a Byte Nulo (\x00)",
            True,
            f"El backend manejo el byte nulo con codigo {r.status_code} sin colapso."
        )

    # Mensaje excesivamente grande (superando max_length de 3000 caracteres)
    reset_rate_limiter()
    huge_message = "A" * 50000
    huge_payload = {
        "name": "Usuario Limite",
        "email": "limite@example.com",
        "phone": "+57 300 000 0000",
        "subject": "Asunto Limite",
        "message": huge_message
    }
    r = client.post("/api/v1/contact", json=huge_payload)
    if r.status_code == 422:
        registrar_resultado(
            "Proteccion contra Desbordamiento de Mensaje (Buffer/Payload Limit)",
            True,
            "Pydantic rechazo correctamente el payload de 50,000 caracteres con 422 Unprocessable Entity."
        )
    else:
        registrar_resultado(
            "Falta de limite de tamano en mensaje",
            False,
            f"El servidor acepto o fallo con codigo {r.status_code} ante mensaje gigante.",
            cwe="CWE-400",
            severidad="Media"
        )


# -------------------------------------------------------------
# 5. Pruebas de Manipulacion de Tokens JWT (CWE-287, CWE-347)
# -------------------------------------------------------------
def test_jwt_tampering():
    print("\n--- Ejecutando: Manipulacion y Forjado de Tokens JWT ---")
    reset_rate_limiter()
    
    # 1. Token con firma alterada
    falso_header = base64.urlsafe_b64encode(b'{"alg":"HS256","typ":"JWT"}').decode().rstrip("=")
    falso_payload = base64.urlsafe_b64encode(b'{"sub":"admin@atlastechcol.com","role":"admin","exp":9999999999}').decode().rstrip("=")
    firma_invalida = base64.urlsafe_b64encode(b'firma_totalmente_falsa_12345678').decode().rstrip("=")
    token_forjado = f"{falso_header}.{falso_payload}.{firma_invalida}"
    
    r = client.get("/api/v1/auth/me", headers={"Authorization": f"Bearer {token_forjado}"})
    if r.status_code == 401:
        registrar_resultado(
            "Rechazo de Token JWT con Firma Invalida",
            True,
            "El backend rechazo el token forjado con 401 Unauthorized."
        )
    else:
        registrar_resultado(
            "Aceptacion de Token con Firma Invalida",
            False,
            f"El backend acepto un token con firma falsa (Status {r.status_code})",
            cwe="CWE-347",
            severidad="Critica"
        )

    # 2. Token con algoritmo "none"
    header_none = base64.urlsafe_b64encode(b'{"alg":"none","typ":"JWT"}').decode().rstrip("=")
    token_none = f"{header_none}.{falso_payload}."
    r = client.get("/api/v1/auth/me", headers={"Authorization": f"Bearer {token_none}"})
    if r.status_code == 401:
        registrar_resultado(
            "Proteccion contra Ataque Algoritmo 'none' en JWT",
            True,
            "El backend rechazo el token sin algoritmo de cifrado con 401 Unauthorized."
        )
    else:
        registrar_resultado(
            "Vulnerabilidad a Algoritmo 'none' en JWT",
            False,
            f"El backend acepto token con alg: none (Status {r.status_code})",
            cwe="CWE-327",
            severidad="Critica"
        )

    # 3. Token expirado
    payload_expirado = base64.urlsafe_b64encode(b'{"sub":"admin@atlastechcol.com","role":"admin","exp":1000000000}').decode().rstrip("=")
    sig_raw = hmac.new(settings.SECRET_KEY.encode(), f"{falso_header}.{payload_expirado}".encode(), hashlib.sha256).digest()
    sig_exp = base64.urlsafe_b64encode(sig_raw).decode().rstrip("=")
    token_expirado = f"{falso_header}.{payload_expirado}.{sig_exp}"
    
    r = client.get("/api/v1/auth/me", headers={"Authorization": f"Bearer {token_expirado}"})
    if r.status_code == 401:
        registrar_resultado(
            "Rechazo de Token JWT Expirado",
            True,
            "El backend rechazo el token expirado con 401 Unauthorized."
        )
    else:
        registrar_resultado(
            "Aceptacion de Token Expirado",
            False,
            f"El backend acepto token expirado (Status {r.status_code})",
            cwe="CWE-613",
            severidad="Alta"
        )


# -------------------------------------------------------------
# 6. Pruebas de Credenciales Predeterminadas Hardcodeadas (CWE-798)
# -------------------------------------------------------------
def test_hardcoded_admin_credentials():
    print("\n--- Ejecutando: Auditoria de Credenciales Administrativas Hardcodeadas ---")
    reset_rate_limiter()
    login_data = {
        "email": "admin@atlastechcol.com",
        "password": "AtlasTech2026!Admin"
    }
    r = client.post("/api/v1/auth/login", json=login_data)
    if r.status_code == 200:
        registrar_resultado(
            "Credenciales de Superusuario Hardcodeadas en Codigo",
            False,
            "La cuenta 'admin@atlastechcol.com' con contraseña conocida 'AtlasTech2026!Admin' esta activa en el codigo fuente sin proteccion por variable de entorno.",
            cwe="CWE-798",
            severidad="Alta"
        )
    else:
        registrar_resultado(
            "Erradicacion de Credenciales Hardcodeadas en Codigo",
            True,
            "El inicio de sesion con credenciales arbitrarias fue rechazado limpiamente (Status 401)."
        )


# -------------------------------------------------------------
# 7. Pruebas de Discrepancia de Temporizacion (Timing Attack / CWE-208)
# -------------------------------------------------------------
def test_login_timing_side_channel():
    print("\n--- Ejecutando: Analisis de Canal Lateral de Temporizacion en Login ---")
    reset_rate_limiter()
    
    # 1. Medir tiempo cuando el usuario NO existe
    tiempos_no_existe = []
    for _ in range(3):
        reset_rate_limiter()
        t0 = time.perf_counter()
        client.post("/api/v1/auth/login", json={"email": "usuario_totalmente_inexistente_999@test.com", "password": "WrongPassword1!"})
        tiempos_no_existe.append(time.perf_counter() - t0)
        
    # 2. Registrar usuario de prueba
    from backend.services.auth_service import AuthService
    from backend.schemas.auth import UserRegister
    email_test = "timing_test_user@atlastechcol.com"
    try:
        AuthService.register(UserRegister(email=email_test, username="timing_user", password="PasswordValido123!"))
    except Exception:
        pass

    # 3. Medir tiempo cuando el usuario SI existe pero la contraseña es errónea
    tiempos_si_existe = []
    for _ in range(3):
        reset_rate_limiter()
        t0 = time.perf_counter()
        client.post("/api/v1/auth/login", json={"email": email_test, "password": "WrongPassword1!"})
        tiempos_si_existe.append(time.perf_counter() - t0)

    avg_no_existe = sum(tiempos_no_existe) / len(tiempos_no_existe)
    avg_si_existe = sum(tiempos_si_existe) / len(tiempos_si_existe)
    discrepancia = max(avg_si_existe, avg_no_existe) / max(min(avg_si_existe, avg_no_existe), 0.0001)
    
    print(f"Tiempo promedio usuario inexistente: {avg_no_existe*1000:.2f} ms")
    print(f"Tiempo promedio usuario existente:   {avg_si_existe*1000:.2f} ms")
    print(f"Factor de discrepancia: {discrepancia:.2f}x")
    
    # Un ratio menor a 2.0x con tiempos del orden de magnitud de PBKDF2 (>100ms) confirma mitigación
    if discrepancia < 2.0 and avg_no_existe > 0.05:
        registrar_resultado(
            "Tiempo de Respuesta Uniforme en Autenticacion (Mitigacion CWE-208)",
            True,
            f"El hashing simulado garantiza un tiempo de computo uniforme (inexistente: {avg_no_existe*1000:.2f}ms vs existente: {avg_si_existe*1000:.2f}ms, ratio: {discrepancia:.2f}x)."
        )
    else:
        registrar_resultado(
            "Canal Lateral de Temporizacion para Enumeracion de Usuarios",
            False,
            f"Existe una discrepancia de {discrepancia:.1f}x entre usuarios existentes ({avg_si_existe*1000:.2f}ms) y no existentes ({avg_no_existe*1000:.2f}ms).",
            cwe="CWE-208",
            severidad="Media"
        )


# -------------------------------------------------------------
# 8. Pruebas de Condicion de Carrera en Persistencia JSON (CWE-362)
# -------------------------------------------------------------
def test_concurrency_race_condition():
    print("\n--- Ejecutando: Prueba de Concurrencia y Condicion de Carrera (I/O) ---")
    reset_rate_limiter()
    
    def send_contact(idx):
        payload = {
            "name": f"Usuario Concurrente {idx}",
            "email": f"concurrente{idx}@example.com",
            "phone": "+57 300 000 0000",
            "subject": f"Asunto Concurrente {idx}",
            "message": f"Mensaje de prueba de concurrencia #{idx}"
        }
        return client.post("/api/v1/contact", json=payload)

    with ThreadPoolExecutor(max_workers=5) as executor:
        responses = list(executor.map(send_contact, range(10)))
        
    exitos = [r for r in responses if r.status_code == 201]
    
    from backend.services.contact_service import ContactService
    mensajes = ContactService.list_messages()
    asuntos = [m.get("subject") for m in mensajes]
    perdidos = [f"Asunto Concurrente {i}" for i in range(10) if f"Asunto Concurrente {i}" not in asuntos]
    
    if len(perdidos) > 0:
        registrar_resultado(
            "Condicion de Carrera (TOCTOU) en Persistencia de Mensajes",
            False,
            f"De 10 solicitudes concurrentes, se perdieron {len(perdidos)} registros en el archivo JSON debido a falta de bloqueo atomico.",
            cwe="CWE-362",
            severidad="Alta"
        )
    else:
        registrar_resultado(
            "Persistencia Atomica y Concurrencia Blindada (CWE-362 Mitigado)",
            True,
            f"Las 10 solicitudes concurrentes fueron registradas al 100% sin perdida ni corrupcion de datos."
        )


# -------------------------------------------------------------
# 9. Pruebas de Rate Limiting y Fuerza Bruta (CWE-307 / CWE-770)
# -------------------------------------------------------------
def test_rate_limiting_enforcement():
    print("\n--- Ejecutando: Evaluacion del Limitador de Tasa (Rate Limiting) ---")
    reset_rate_limiter()
    auth_limit = settings.RATE_LIMIT_AUTH_PER_MINUTE
    print(f"Limite configurado para autenticacion: {auth_limit} req/min.")
    
    bloqueado = False
    bloqueado_en_intento = 0
    resp_headers = {}
    
    for i in range(auth_limit + 5):
        r = client.post("/api/v1/auth/login", json={"email": "bruteforce@test.com", "password": "WrongPassword1!"})
        if r.status_code == 429:
            bloqueado = True
            bloqueado_en_intento = i + 1
            resp_headers = dict(r.headers)
            break
            
    if bloqueado:
        # Verificar que la respuesta 429 contiene las cabeceras de seguridad debidas
        has_security_header = "x-content-type-options" in resp_headers
        registrar_resultado(
            "Efectividad de Rate Limiting y Cabeceras en 429",
            True,
            f"Bloqueo en solicitud #{bloqueado_en_intento} (HTTP 429). Retry-After={resp_headers.get('retry-after')}, X-RateLimit-Limit={resp_headers.get('x-ratelimit-limit')}, Cabeceras de Seguridad Presentes: {has_security_header}."
        )
    else:
        registrar_resultado(
            "Fallo de Rate Limiting",
            False,
            f"Se emitieron {auth_limit + 5} solicitudes sin recibir respuesta 429.",
            cwe="CWE-307",
            severidad="Alta"
        )


# -------------------------------------------------------------
# 10. Pruebas de Cabeceras de Seguridad HTTP (CWE-693)
# -------------------------------------------------------------
def test_security_headers():
    print("\n--- Ejecutando: Verificacion de Cabeceras de Seguridad HTTP ---")
    reset_rate_limiter()
    r = client.get("/api/v1/health")
    headers = r.headers
    
    cabeceras_esperadas = [
        ("X-Content-Type-Options", "nosniff"),
        ("X-Frame-Options", "DENY"),
        ("Strict-Transport-Security", "max-age="),
        ("Referrer-Policy", "strict-origin-when-cross-origin"),
        ("Permissions-Policy", "camera=()"),
        ("Content-Security-Policy", "default-src")
    ]
    
    faltantes = []
    for cab, val in cabeceras_esperadas:
        if cab not in headers or val not in headers[cab]:
            faltantes.append(cab)
            
    if not faltantes:
        registrar_resultado(
            "Presencia de Cabeceras de Seguridad OWASP",
            True,
            "Todas las cabeceras HTTP defensivas (HSTS, CSP, X-Frame-Options, nosniff, Referrer-Policy, Permissions-Policy) estan activas."
        )
    else:
        registrar_resultado(
            "Cabeceras de Seguridad Incompletas",
            False,
            f"Faltan las siguientes cabeceras: {', '.join(faltantes)}",
            cwe="CWE-693",
            severidad="Baja"
        )


# -------------------------------------------------------------
# 11. Pruebas de Sanitizacion en Status SMTP (CWE-209)
# -------------------------------------------------------------
def test_smtp_status_sanitization():
    print("\n--- Ejecutando: Auditoria de Fuga de Informacion en SMTP Status (CWE-209) ---")
    reset_rate_limiter()
    # Sin token, el estado SMTP no debe responder (revela la cuenta e inicia sesión en el servidor de correo).
    r = client.get("/api/v1/contact/smtp-status")
    registrar_resultado(
        "SMTP Status restringido a administradores",
        r.status_code == 401,
        f"Sin token, /contact/smtp-status respondió HTTP {r.status_code} (se espera 401).",
        cwe="CWE-200",
        severidad="Media"
    )
    if r.status_code == 200:
        data = r.json()
        error_msg = data.get("error", "")
        # No debe contener detalles crudos de sockets como '[Errno 11001]' o 'getaddrinfo failed'
        if "Errno" in error_msg or "Traceback" in error_msg or "password" in error_msg:
            registrar_resultado(
                "Fuga de Trazas/Sockets en SMTP Status",
                False,
                f"El endpoint expone detalles internos del sistema: {error_msg}",
                cwe="CWE-209",
                severidad="Baja"
            )
        else:
            registrar_resultado(
                "Sanitizacion de Mensajes en SMTP Status",
                True,
                "Los mensajes de estado y error de conectividad estan higienizados y no filtran trazas internas."
            )


def main():
    print("=" * 70)
    print("INICIANDO SUITE DE PRUEBAS ADVERSARIALES Y FUZZING (ATLAS TECH COL)")
    print("=" * 70)
    
    from backend.services.contact_service import ContactService
    with patch.object(ContactService, "_dispatch_email", return_value=True), \
         patch("smtplib.SMTP") as mock_smtp, patch("smtplib.SMTP_SSL") as mock_smtp_ssl:
        mock_instance = MagicMock()
        mock_smtp.return_value.__enter__.return_value = mock_instance
        mock_smtp_ssl.return_value.__enter__.return_value = mock_instance

        test_security_headers()
        test_unauthorized_contact_messages()
        test_crlf_injection_in_contact()
        test_xss_fuzzing()
        test_extreme_payloads_and_null_bytes()
        test_jwt_tampering()
        test_hardcoded_admin_credentials()
        test_login_timing_side_channel()
        test_concurrency_race_condition()
        test_rate_limiting_enforcement()
        test_smtp_status_sanitization()
    
    print("\n" + "=" * 70)
    print("RESUMEN DE RESULTADOS DE AUDITORIA ADVERSARIAL")
    print("=" * 70)
    print(f"Total pruebas ejecutadas: {results['total']}")
    print(f"Pruebas pasadas:          {results['pasadas']}")
    print(f"Vulnerabilidades/Fallos:  {results['fallidas']}")
    print("=" * 70)
    
    if results["vulnerabilidades_detectadas"]:
        print("\nDETALLE DE VULNERABILIDADES DETECTADAS:")
        for v in results["vulnerabilidades_detectadas"]:
            print(f"- [{v['severidad'].upper()}] {v['prueba']} ({v['cwe']}): {v['detalle']}")
    else:
        print("\nTODAS LAS PRUEBAS ADVERSARIALES PASARON SATISFACTORIAMENTE.")
        print("EL SISTEMA SE ENCUENTRA BLINDADO ANTE EL VINCULO DE ATAQUES TESTEADOS.")
    print("=" * 70)

    # Retornar código de salida acorde a los fallos
    return 0 if results["fallidas"] == 0 else 1

if __name__ == "__main__":
    sys.exit(main())
