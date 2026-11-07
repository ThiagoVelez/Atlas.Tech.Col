"""
Endpoints de atención a clientes y mensajes de contacto (API v1).
"""

from fastapi import APIRouter, status
from backend.schemas.contact import ContactCreate, ContactResponse
from backend.services.contact_service import ContactService

router = APIRouter(prefix="/contact", tags=["Contacto"])


@router.post("", response_model=ContactResponse, status_code=status.HTTP_201_CREATED)
async def submit_contact(data: ContactCreate):
    """
    Recibe, sanitiza, persiste y registra solicitudes de contacto institucional y comercial.
    """
    return ContactService.process_message(data)


@router.get("/messages", tags=["Contacto"])
async def get_contact_messages():
    """
    Lista los mensajes recibidos para auditoría interna y verificación de despacho.
    """
    mensajes = ContactService.list_messages()
    return {
        "total": len(mensajes),
        "mensajes": mensajes
    }


@router.get("/smtp-status", tags=["Contacto"])
async def check_smtp_status():
    """
    Verifica el estado del servicio de despacho SMTP y la configuración en el entorno.
    """
    return ContactService.test_smtp_connection()

