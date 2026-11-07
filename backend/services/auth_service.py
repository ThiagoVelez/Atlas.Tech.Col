"""
Servicio de dominio para autenticación y gestión de usuarios.
Separa la lógica de negocio de la capa de presentación (Controladores/Rutas).
"""

import uuid
from typing import Optional
from backend.core.config import settings
from backend.core.security import hash_password, verify_password
from backend.schemas.auth import UserRegister, UserOut

# Almacenamiento seguro en memoria para usuarios (reemplazable por persistencia SQL)
# Formato: { email: { "id", "email", "username", "hashed_password", "role", "is_active" } }
_USERS_DB: dict[str, dict] = {}

# Hash simulado para mitigación de ataques por canal lateral de temporización (CWE-208)
_DUMMY_SALT_PASSWORD = hash_password("atlas_timing_defense_dummy_hash_2026")

# Inicializar administrador únicamente si se suministra contraseña por variable de entorno
if settings.ADMIN_EMAIL and settings.ADMIN_PASSWORD:
    _ADMIN_SALT_PASSWORD = hash_password(settings.ADMIN_PASSWORD)
    _USERS_DB[settings.ADMIN_EMAIL.lower()] = {
        "id": str(uuid.uuid4()),
        "email": settings.ADMIN_EMAIL.lower(),
        "username": "admin_atlas",
        "hashed_password": _ADMIN_SALT_PASSWORD,
        "role": "admin",
        "is_active": True
    }


class AuthService:
    @staticmethod
    def register(data: UserRegister, role: str = "user") -> Optional[UserOut]:
        """Registra un nuevo usuario aplicando hashing seguro a la contraseña."""
        email_key = data.email.lower()
        if email_key in _USERS_DB:
            return None  # Usuario ya existe
        
        user_id = str(uuid.uuid4())
        hashed_pw = hash_password(data.password)
        
        user_record = {
            "id": user_id,
            "email": email_key,
            "username": data.username,
            "hashed_password": hashed_pw,
            "role": role,
            "is_active": True
        }
        _USERS_DB[email_key] = user_record
        
        return UserOut(
            id=user_id,
            email=email_key,
            username=data.username,
            role=role,
            is_active=True
        )

    @staticmethod
    def authenticate(email: str, plain_password: str) -> Optional[UserOut]:
        """
        Autentica las credenciales comparando hashes de contraseña en tiempo constante.
        Ejecuta verificación ficticia si el usuario no existe para prevenir enumeración por temporización (CWE-208).
        """
        email_key = email.lower()
        user = _USERS_DB.get(email_key)
        if not user:
            # Ejecución defensiva constante para igualar tiempos de cómputo PBKDF2
            verify_password(plain_password, _DUMMY_SALT_PASSWORD)
            return None
        
        if not user["is_active"]:
            verify_password(plain_password, _DUMMY_SALT_PASSWORD)
            return None
        
        if not verify_password(plain_password, user["hashed_password"]):
            return None
        
        return UserOut(
            id=user["id"],
            email=user["email"],
            username=user["username"],
            role=user["role"],
            is_active=user["is_active"]
        )

    @staticmethod
    def get_by_id(user_id: str) -> Optional[UserOut]:
        """Busca un usuario por su identificador único."""
        for user in _USERS_DB.values():
            if user["id"] == user_id:
                return UserOut(
                    id=user["id"],
                    email=user["email"],
                    username=user["username"],
                    role=user["role"],
                    is_active=user["is_active"]
                )
        return None

    @staticmethod
    def get_by_email(email: str) -> Optional[UserOut]:
        """Busca un usuario por su correo electrónico."""
        user = _USERS_DB.get(email.lower())
        if not user:
            return None
        return UserOut(
            id=user["id"],
            email=user["email"],
            username=user["username"],
            role=user["role"],
            is_active=user["is_active"]
        )

