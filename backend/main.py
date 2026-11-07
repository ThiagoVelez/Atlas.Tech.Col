"""
Punto de entrada principal del backend en Python (FastAPI).
Ensambla la aplicación con arquitectura en capas, middleware de seguridad y rutas versionadas.
"""

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from starlette.exceptions import HTTPException as StarletteHTTPException
from fastapi.exceptions import RequestValidationError

from backend.core.config import settings
from backend.core.middleware import (
    SecurityHeadersMiddleware,
    RateLimitMiddleware,
    AuditLogMiddleware
)
from backend.core.errors import (
    http_exception_handler,
    validation_exception_handler,
    unhandled_exception_handler
)
from backend.api.v1.router import api_v1_router

# Inicialización de la aplicación FastAPI con documentación OpenAPI
app = FastAPI(
    title=settings.PROJECT_NAME,
    version=settings.VERSION,
    description="Backend seguro desarrollado en Python con FastAPI, JWT y defensas OWASP.",
    docs_url="/docs",
    redoc_url="/redoc"
)

# Middlewares ordenados defensivamente (Starlette ejecuta el último añadido primero)
# Flujo de petición: AuditLog -> CORS -> SecurityHeaders -> RateLimit -> Router
app.add_middleware(RateLimitMiddleware)
app.add_middleware(SecurityHeadersMiddleware)
app.add_middleware(
    CORSMiddleware,
    allow_origins=settings.ALLOWED_ORIGINS,
    allow_credentials=True,
    allow_methods=["GET", "POST", "PUT", "DELETE", "OPTIONS"],
    allow_headers=["*"],
    max_age=600
)
app.add_middleware(AuditLogMiddleware)

# 3. Manejadores de excepciones seguros
app.add_exception_handler(StarletteHTTPException, http_exception_handler)
app.add_exception_handler(RequestValidationError, validation_exception_handler)
app.add_exception_handler(Exception, unhandled_exception_handler)

# 4. Inclusión de rutas
app.include_router(api_v1_router, prefix=settings.API_V1_STR)
app.include_router(api_v1_router, prefix="/api")  # Compatibilidad directa con prefijo /api


@app.get("/", tags=["Raíz"])
async def root():
    return {
        "sistema": settings.PROJECT_NAME,
        "version": settings.VERSION,
        "estado": "activo",
        "seguridad": "OWASP Top 10 + ISO/IEC 27001",
        "documentacion": "/docs"
    }


if __name__ == "__main__":
    import uvicorn
    uvicorn.run("backend.main:app", host=settings.HOST, port=settings.PORT, reload=True)

