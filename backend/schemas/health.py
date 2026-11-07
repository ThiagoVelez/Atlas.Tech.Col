"""
Esquema de estado y verificación de salud de la API.
"""

from pydantic import BaseModel


class SecurityStatus(BaseModel):
    rate_limiting_enabled: bool
    security_headers_enabled: bool
    cors_restricted: bool
    auth_algorithm: str


class HealthResponse(BaseModel):
    status: str
    version: str
    timestamp: str
    security: SecurityStatus

