"""
Middlewares de seguridad:
1. Encabezados de seguridad HTTP (OWASP / ISO 27001).
2. Limitador de tasa por ventana deslizante (Rate Limiter anti DoS / Fuerza Bruta).
3. Registro de auditoría estructurado.
"""

import time
import logging
from collections import defaultdict
from typing import Callable
from starlette.middleware.base import BaseHTTPMiddleware
from starlette.requests import Request
from starlette.responses import Response, JSONResponse
from backend.core.config import settings

# Configurar registrador de auditoría
logger = logging.getLogger("atlas.security")
logger.setLevel(logging.INFO)
if not logger.handlers:
    handler = logging.StreamHandler()
    formatter = logging.Formatter("[%(asctime)s] [%(levelname)s] [SEGURIDAD] %(message)s")
    handler.setFormatter(formatter)
    logger.addHandler(handler)


class SecurityHeadersMiddleware(BaseHTTPMiddleware):
    """
    Inyecta encabezados de seguridad HTTP estrictos según las recomendaciones de OWASP.
    """
    async def dispatch(self, request: Request, call_next: Callable) -> Response:
        response = await call_next(request)
        
        # Prevenir MIME-sniffing
        response.headers["X-Content-Type-Options"] = "nosniff"
        
        # Prevenir Clickjacking
        response.headers["X-Frame-Options"] = "DENY"
        
        # Protección XSS en navegadores legados
        response.headers["X-XSS-Protection"] = "1; mode=block"
        
        # HSTS (Transporte seguro forzado)
        response.headers["Strict-Transport-Security"] = "max-age=31536000; includeSubDomains"
        
        # Política de referencia restrictiva
        response.headers["Referrer-Policy"] = "strict-origin-when-cross-origin"
        
        # Restricción de APIs del navegador
        response.headers["Permissions-Policy"] = "camera=(), microphone=(), geolocation=(), payment=()"
        
        # Política de seguridad de contenido (CSP defensiva)
        response.headers["Content-Security-Policy"] = (
            "default-src 'self'; "
            "script-src 'self' 'unsafe-inline' https://cdn.tailwindcss.com; "
            "style-src 'self' 'unsafe-inline' https://fonts.googleapis.com; "
            "font-src 'self' https://fonts.gstatic.com data:; "
            "img-src 'self' data: https: blob:; "
            "connect-src 'self' http://localhost:3000 http://localhost:3001;"
        )
        
        return response


class RateLimitMiddleware(BaseHTTPMiddleware):
    """
    Limitador de tasa por IP utilizando ventana deslizante en memoria.
    Mitiga ataques de denegación de servicio (DoS) y fuerza bruta en autenticación.
    """
    def __init__(self, app):
        super().__init__(app)
        # Diccionario con marcas de tiempo de solicitudes por IP: { ip: [timestamp1, timestamp2, ...] }
        self.requests_history: dict[str, list[float]] = defaultdict(list)
        self.window_seconds: int = 60

    async def dispatch(self, request: Request, call_next: Callable) -> Response:
        client_ip = request.client.host if request.client else "127.0.0.1"
        now = time.time()
        
        # Determinar límite según la ruta (autenticación más estricta)
        is_auth_route = "/auth/login" in request.url.path or "/auth/register" in request.url.path
        max_requests = settings.RATE_LIMIT_AUTH_PER_MINUTE if is_auth_route else settings.RATE_LIMIT_GLOBAL_PER_MINUTE
        
        # Limpiar marcas de tiempo fuera de la ventana
        cutoff = now - self.window_seconds
        timestamps = [t for t in self.requests_history[client_ip] if t > cutoff]
        
        if len(timestamps) >= max_requests:
            retry_after = int(self.window_seconds - (now - timestamps[0]))
            logger.warning(
                f"Tasa de solicitudes excedida para IP: {client_ip} en ruta: {request.url.path}. "
                f"Solicitudes en ventana: {len(timestamps)}/{max_requests}"
            )
            return JSONResponse(
                status_code=429,
                content={
                    "error": "Demasiadas solicitudes. Límite de tasa excedido para prevenir abusos.",
                    "codigo": "RATE_LIMIT_EXCEEDED",
                    "reintentar_en_segundos": max(1, retry_after)
                },
                headers={
                    "Retry-After": str(max(1, retry_after)),
                    "X-RateLimit-Limit": str(max_requests),
                    "X-RateLimit-Remaining": "0"
                }
            )
        
        # Registrar marca de tiempo actual
        timestamps.append(now)
        self.requests_history[client_ip] = timestamps
        
        remaining = max_requests - len(timestamps)
        response = await call_next(request)
        response.headers["X-RateLimit-Limit"] = str(max_requests)
        response.headers["X-RateLimit-Remaining"] = str(max(0, remaining))
        return response


class AuditLogMiddleware(BaseHTTPMiddleware):
    """
    Registra eventos de auditoría para cada petición HTTP.
    Cumple con el principio de mínima revelación (no registra secretos ni contraseñas).
    """
    async def dispatch(self, request: Request, call_next: Callable) -> Response:
        start_time = time.time()
        client_ip = request.client.host if request.client else "unknown"
        
        response = await call_next(request)
        duration_ms = (time.time() - start_time) * 1000
        
        # Log estructurado
        logger.info(
            f"{client_ip} - \"{request.method} {request.url.path}\" "
            f"Status: {response.status_code} ({duration_ms:.2f}ms)"
        )
        return response

