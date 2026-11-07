"""
Esquemas de validación de autenticación y usuarios con Pydantic.
Aplica validaciones estrictas de formato, longitud y complejidad de contraseñas con regex nativo.
"""

import re
from typing import Optional
from pydantic import BaseModel, Field, field_validator

EMAIL_REGEX = r'^[a-zA-Z0-9_.+-]+@[a-zA-Z0-9-]+\.[a-zA-Z0-9-.]+$'


class UserRegister(BaseModel):
    email: str = Field(..., min_length=5, max_length=120, description="Correo electrónico")
    username: str = Field(..., min_length=3, max_length=32, description="Nombre de usuario alfanumérico")
    password: str = Field(..., min_length=8, max_length=64, description="Contraseña segura")

    @field_validator('email')
    @classmethod
    def validate_email_format(cls, v: str) -> str:
        clean = v.strip().lower()
        if not re.match(EMAIL_REGEX, clean):
            raise ValueError("El formato del correo electrónico es inválido.")
        return clean

    @field_validator('username')
    @classmethod
    def validate_username(cls, v: str) -> str:
        if not re.match(r'^[a-zA-Z0-9_\-]+$', v):
            raise ValueError("El nombre de usuario solo puede contener letras, números, guiones y guiones bajos.")
        return v.strip()

    @field_validator('password')
    @classmethod
    def validate_password_strength(cls, v: str) -> str:
        if not re.search(r'[A-Z]', v):
            raise ValueError("La contraseña debe incluir al menos una letra mayúscula.")
        if not re.search(r'[a-z]', v):
            raise ValueError("La contraseña debe incluir al menos una letra minúscula.")
        if not re.search(r'[0-9]', v):
            raise ValueError("La contraseña debe incluir al menos un número.")
        if not re.search(r'[\W_]', v):
            raise ValueError("La contraseña debe incluir al menos un carácter especial.")
        return v


class UserLogin(BaseModel):
    email: str = Field(..., min_length=5, max_length=120, description="Correo electrónico del usuario")
    password: str = Field(..., min_length=1, max_length=128, description="Contraseña del usuario")

    @field_validator('email')
    @classmethod
    def validate_login_email(cls, v: str) -> str:
        clean = v.strip().lower()
        if not re.match(EMAIL_REGEX, clean):
            raise ValueError("El formato del correo electrónico es inválido.")
        return clean


class UserOut(BaseModel):
    id: str
    email: str
    username: str
    role: str
    is_active: bool


class TokenResponse(BaseModel):
    access_token: str
    token_type: str = "bearer"
    expires_in_minutes: int
    user: UserOut
