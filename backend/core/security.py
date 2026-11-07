"""
Módulo de seguridad criptográfica y autenticación JWT.
Implementa PBKDF2-HMAC-SHA256 con 600,000 iteraciones y comparaciones en tiempo constante.
"""

import hashlib
import hmac
import secrets
from datetime import datetime, timedelta, timezone
from typing import Any, Optional
import jwt
from backend.core.config import settings

# Constantes de derivación de claves según recomendaciones OWASP
PBKDF2_ITERATIONS = 600_000
SALT_BYTES = 32


def generate_salt() -> str:
    """Genera una sal criptográfica segura en formato hexadecimal."""
    return secrets.token_hex(SALT_BYTES)


def hash_password(password: str, salt: Optional[str] = None) -> str:
    """
    Calcula el hash de una contraseña usando PBKDF2-HMAC-SHA256.
    Formato retornado: <salt>$<hash_hex>
    """
    if not salt:
        salt = generate_salt()
        
    derived = hashlib.pbkdf2_hmac(
        hash_name='sha256',
        password=password.encode('utf-8'),
        salt=salt.encode('utf-8'),
        iterations=PBKDF2_ITERATIONS
    )
    return f"{salt}${derived.hex()}"


def verify_password(plain_password: str, hashed_password: str) -> bool:
    """
    Verifica una contraseña en texto plano contra su hash almacenado.
    Utiliza hmac.compare_digest para prevenir ataques de temporización (timing attacks).
    """
    try:
        salt, expected_hash = hashed_password.split('$', 1)
        actual_derived = hashlib.pbkdf2_hmac(
            hash_name='sha256',
            password=plain_password.encode('utf-8'),
            salt=salt.encode('utf-8'),
            iterations=PBKDF2_ITERATIONS
        )
        return hmac.compare_digest(actual_derived.hex(), expected_hash)
    except Exception:
        return False


def create_access_token(subject: str, role: str = "user", expires_delta: Optional[timedelta] = None) -> str:
    """
    Emite un token JWT firmado criptográficamente con tiempo de expiración y rol.
    """
    now = datetime.now(timezone.utc)
    if expires_delta:
        expire = now + expires_delta
    else:
        expire = now + timedelta(minutes=settings.ACCESS_TOKEN_EXPIRE_MINUTES)
        
    payload: dict[str, Any] = {
        "sub": subject,
        "role": role,
        "iat": int(now.timestamp()),
        "exp": int(expire.timestamp())
    }
    
    encoded_jwt = jwt.encode(payload, settings.SECRET_KEY, algorithm=settings.ALGORITHM)
    return encoded_jwt


def decode_access_token(token: str) -> Optional[dict[str, Any]]:
    """
    Decodifica y valida la firma y expiración de un token JWT.
    Retorna el payload verificado o None si es inválido o expiró.
    """
    try:
        payload = jwt.decode(token, settings.SECRET_KEY, algorithms=[settings.ALGORITHM])
        return payload
    except jwt.PyJWTError:
        return None

