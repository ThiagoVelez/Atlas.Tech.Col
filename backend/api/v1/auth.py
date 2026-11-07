"""
Endpoints de autenticación y gestión de sesiones (API v1).
"""

from fastapi import APIRouter, HTTPException, status, Depends
from backend.schemas.auth import UserRegister, UserLogin, TokenResponse, UserOut
from backend.services.auth_service import AuthService
from backend.core.security import create_access_token
from backend.core.config import settings
from backend.api.deps import get_current_user

router = APIRouter(prefix="/auth", tags=["Autenticación"])


@router.post("/register", response_model=UserOut, status_code=status.HTTP_201_CREATED)
async def register(user_in: UserRegister):
    """
    Registra una nueva cuenta de usuario con validaciones de robustez en la contraseña.
    """
    user = AuthService.register(user_in)
    if not user:
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail="Ya existe una cuenta registrada con este correo electrónico."
        )
    return user


@router.post("/login", response_model=TokenResponse)
async def login(credentials: UserLogin):
    """
    Inicia sesión verificando credenciales con hash en tiempo constante y emite un JWT firmado.
    """
    user = AuthService.authenticate(credentials.email, credentials.password)
    if not user:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Credenciales incorrectas. Verifique su correo y contraseña."
        )
    
    token = create_access_token(subject=user.email, role=user.role)
    return TokenResponse(
        access_token=token,
        token_type="bearer",
        expires_in_minutes=settings.ACCESS_TOKEN_EXPIRE_MINUTES,
        user=user
    )


@router.get("/me", response_model=UserOut)
async def get_profile(current_user: UserOut = Depends(get_current_user)):
    """
    Retorna el perfil del usuario autenticado actual mediante su token JWT.
    """
    return current_user

