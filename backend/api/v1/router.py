"""
Enrutador maestro de la versión 1 de la API.
"""

from fastapi import APIRouter
from backend.api.v1.auth import router as auth_router
from backend.api.v1.contact import router as contact_router
from backend.api.v1.health import router as health_router

api_v1_router = APIRouter()
api_v1_router.include_router(health_router)
api_v1_router.include_router(auth_router)
api_v1_router.include_router(contact_router)

