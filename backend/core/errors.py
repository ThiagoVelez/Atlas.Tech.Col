"""
Manejadores de errores centralizados y protegidos contra fugas de información.
Nunca expone trazas de error (tracebacks) ni detalles internos del servidor al cliente.
"""

import logging
from fastapi import Request, status
from fastapi.responses import JSONResponse
from fastapi.exceptions import RequestValidationError
from starlette.exceptions import HTTPException as StarletteHTTPException

logger = logging.getLogger("atlas.errors")


async def http_exception_handler(request: Request, exc: StarletteHTTPException) -> JSONResponse:
    """Maneja excepciones HTTP conocidas devolviendo una estructura consistente."""
    detail = exc.detail if isinstance(exc.detail, str) else "Error en la solicitud"
    return JSONResponse(
        status_code=exc.status_code,
        content={
            "error": detail,
            "codigo": f"HTTP_{exc.status_code}",
            "ruta": request.url.path
        }
    )


async def validation_exception_handler(request: Request, exc: RequestValidationError) -> JSONResponse:
    """Maneja errores de validación de esquemas Pydantic sanitizando los mensajes."""
    errores_sanitizados = []
    for err in exc.errors():
        campo = ".".join(str(loc) for loc in err.get("loc", []))
        msg = err.get("msg", "Dato inválido")
        errores_sanitizados.append({"campo": campo, "mensaje": msg})

    return JSONResponse(
        status_code=status.HTTP_422_UNPROCESSABLE_ENTITY,
        content={
            "error": "Los datos enviados no cumplen con el formato o restricciones de seguridad.",
            "codigo": "VALIDATION_ERROR",
            "detalles": errores_sanitizados
        }
    )


async def unhandled_exception_handler(request: Request, exc: Exception) -> JSONResponse:
    """Captura cualquier excepción no manejada previniendo la fuga de trazas."""
    logger.error(f"Error interno no controlado en {request.method} {request.url.path}: {exc}", exc_info=True)
    return JSONResponse(
        status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
        content={
            "error": "Ha ocurrido un error interno en el servidor. Por favor, intente nuevamente más tarde.",
            "codigo": "INTERNAL_SERVER_ERROR"
        }
    )

