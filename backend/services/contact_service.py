"""
Servicio para procesamiento seguro de solicitudes de contacto.
Almacena y gestiona los mensajes de clientes potenciales con trazabilidad.
"""

import uuid
from datetime import datetime, timezone
from backend.schemas.contact import ContactCreate, ContactResponse

_MESSAGES_DB: list[dict] = []


class ContactService:
    @staticmethod
    def process_message(data: ContactCreate) -> ContactResponse:
        """Registra el mensaje sanitizado y asigna un identificador de ticket único."""
        ticket_id = f"ATLAS-{uuid.uuid4().hex[:8].upper()}"
        
        record = {
            "ticket_id": ticket_id,
            "name": data.name,
            "email": data.email,
            "phone": data.phone,
            "subject": data.subject,
            "message": data.message,
            "created_at": datetime.now(timezone.utc).isoformat()
        }
        _MESSAGES_DB.append(record)
        
        return ContactResponse(
            success=True,
            mensaje="Su solicitud ha sido recibida y protegida con éxito. Nuestro equipo se comunicará en breve.",
            ticket_id=ticket_id
        )

