"""
Configuración centralizada y tipada del backend.
Carga variables de entorno de forma segura con valores predeterminados defensivos.
"""

import os
import secrets
from pathlib import Path
from dotenv import load_dotenv

# Cargar variables de entorno desde .env.local o .env si existen
BASE_DIR = Path(__file__).resolve().parent.parent.parent
env_local_path = BASE_DIR / ".env.local"
env_path = BASE_DIR / ".env"

if env_local_path.exists():
    load_dotenv(dotenv_path=env_local_path)
elif env_path.exists():
    load_dotenv(dotenv_path=env_path)


class Settings:
    PROJECT_NAME: str = "Atlas Tech Col - API Segura"
    VERSION: str = "1.0.0"
    API_V1_STR: str = "/api/v1"
    
    # Clave secreta para JWT. Debe venir de la variable de entorno JWT_SECRET_KEY.
    # Si falta (o es muy corta), se genera una aleatoria en cada arranque: nunca hay una clave
    # fija en el código que permita a alguien con acceso al repositorio firmar tokens válidos.
    _env_secret = os.getenv("JWT_SECRET_KEY", "")
    SECRET_KEY: str = _env_secret if len(_env_secret) >= 32 else secrets.token_urlsafe(64)
    ALGORITHM: str = "HS256"
    ACCESS_TOKEN_EXPIRE_MINUTES: int = int(os.getenv("ACCESS_TOKEN_EXPIRE_MINUTES", "60"))
    
    # Orígenes permitidos para CORS (estrictamente delimitados)
    ALLOWED_ORIGINS: list[str] = [
        "http://localhost:3000",
        "http://127.0.0.1:3000",
        "http://localhost:5173",
        "http://127.0.0.1:5173",
    ]
    
    # Límites de tasa (Rate Limiting)
    RATE_LIMIT_GLOBAL_PER_MINUTE: int = int(os.getenv("RATE_LIMIT_GLOBAL_PER_MINUTE", "120"))
    RATE_LIMIT_AUTH_PER_MINUTE: int = int(os.getenv("RATE_LIMIT_AUTH_PER_MINUTE", "10"))
    
    # Puerto del servidor
    PORT: int = int(os.getenv("PORT", "3001"))
    HOST: str = os.getenv("HOST", "127.0.0.1")

    # Credenciales de Administrador (Opcionales, gestionadas exclusivamente por variables de entorno)
    ADMIN_EMAIL: str = os.getenv("ADMIN_EMAIL", "admin@atlastechcol.com")
    ADMIN_PASSWORD: str = os.getenv("ADMIN_PASSWORD", "")

    # Despacho y recepción de correos de contacto institucional
    CONTACT_RECEIVER_EMAIL: str = os.getenv("CONTACT_RECEIVER_EMAIL", "atlastechcol@gmail.com")
    SMTP_HOST: str = os.getenv("SMTP_HOST", "smtp.gmail.com")
    SMTP_PORT: int = int(os.getenv("SMTP_PORT", "587"))
    SMTP_USER: str = os.getenv("SMTP_USER", "atlastechcol@gmail.com")
    SMTP_PASSWORD: str = os.getenv("SMTP_PASSWORD", "")
    SMTP_USE_TLS: bool = os.getenv("SMTP_USE_TLS", "true").lower() in ("true", "1", "yes")


settings = Settings()

