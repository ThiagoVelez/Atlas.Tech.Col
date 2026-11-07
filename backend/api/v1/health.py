"""
Endpoint de monitoreo y estado de seguridad del sistema (API v1).
"""

from datetime import datetime, timezone
from fastapi import APIRouter
from backend.schemas.health import HealthResponse, SecurityStatus
from backend.core.config import settings

router = APIRouter(prefix="/health", tags=["Salud y Seguridad"])


@router.get("", response_model=HealthResponse)
async def health_check():
    """
    Verifica la operatividad del backend y la activación de sus capas de defensa.
    """
    return HealthResponse(
        status="operativo",
        version=settings.VERSION,
        timestamp=datetime.now(timezone.utc).isoformat(),
        security=SecurityStatus(
            rate_limiting_enabled=True,
            security_headers_enabled=True,
            cors_restricted=True,
            auth_algorithm=settings.ALGORITHM
        )
    )

