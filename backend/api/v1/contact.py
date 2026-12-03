"""
Endpoints de atención a clientes y mensajes de contacto (API v1).
"""

import math

from fastapi import APIRouter, status, Depends, Query
from backend.schemas.contact import ContactCreate, ContactResponse
from backend.schemas.auth import UserOut
from backend.services.contact_service import ContactService
from backend.api.deps import require_admin

router = APIRouter(prefix="/contact", tags=["Contacto"])


@router.post("", response_model=ContactResponse, status_code=status.HTTP_201_CREATED)
async def submit_contact(data: ContactCreate):
    """
    Recibe, sanitiza, persiste y registra solicitudes de contacto institucional y comercial.
    """
    return ContactService.process_message(data)


@router.get("/messages", tags=["Contacto"])
async def get_contact_messages(
    pagina: int = Query(1, ge=1, le=10_000, description="Número de página, empieza en 1."),
    por_pagina: int = Query(20, ge=1, le=100, description="Mensajes por página (máximo 100)."),
    current_admin: UserOut = Depends(require_admin),
):
    """
    Lista los mensajes recibidos (más recientes primero) para auditoría interna, por páginas,
    para no enviar todo el historial en una sola respuesta.
    Requiere autenticación con rol de administrador (RBAC).
    """
    mensajes = ContactService.list_messages()
    total = len(mensajes)
    inicio = (pagina - 1) * por_pagina
    return {
        "total": total,
        "pagina": pagina,
        "por_pagina": por_pagina,
        "paginas": max(1, math.ceil(total / por_pagina)),
        "mensajes": mensajes[inicio:inicio + por_pagina],
    }


@router.get("/smtp-status", tags=["Contacto"])
async def check_smtp_status(current_admin: UserOut = Depends(require_admin)):
    """
    Verifica el estado del servicio de despacho SMTP y la configuración en el entorno.
    Solo administradores: cada llamada inicia sesión en el servidor de correo con las
    credenciales reales y la respuesta revela la cuenta SMTP.
    """
    return ContactService.test_smtp_connection()

