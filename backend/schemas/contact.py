"""
Esquemas de validación y sanitización para mensajes de contacto.
Previene inyecciones de código HTML, JavaScript (XSS) y datos anómalos.
"""

import html
import re
from typing import Optional
from pydantic import BaseModel, Field, field_validator

EMAIL_REGEX = r'^[a-zA-Z0-9_.+-]+@[a-zA-Z0-9-]+\.[a-zA-Z0-9-.]+$'


class ContactCreate(BaseModel):
    name: str = Field(..., min_length=2, max_length=100, description="Nombre completo del remitente")
    email: str = Field(..., min_length=5, max_length=120, description="Correo de contacto")
    phone: Optional[str] = Field(None, max_length=30, description="Teléfono de contacto opcional")
    subject: str = Field(..., min_length=2, max_length=150, description="Asunto del mensaje")
    message: str = Field(..., min_length=3, max_length=3000, description="Contenido del mensaje")

    @field_validator('email')
    @classmethod
    def validate_contact_email(cls, v: str) -> str:
        clean = v.strip().lower()
        if not re.match(EMAIL_REGEX, clean):
            raise ValueError("El formato del correo electrónico es inválido.")
        return clean

    @field_validator('name', 'subject', 'message')
    @classmethod
    def sanitize_text(cls, v: str) -> str:
        """Escapa entidades HTML para mitigar XSS almacenado o reflejado."""
        sanitized = html.escape(v.strip())
        return sanitized

    @field_validator('phone')
    @classmethod
    def sanitize_phone(cls, v: Optional[str]) -> Optional[str]:
        if not v:
            return None
        cleaned = "".join([c for c in v if c in "0123456789+()- "])
        return cleaned.strip()


class ContactResponse(BaseModel):
    success: bool
    mensaje: str
    ticket_id: str
    email_destinatario: str = "atlastechcol@gmail.com"
    email_notificado: bool = False
    fecha: Optional[str] = None
