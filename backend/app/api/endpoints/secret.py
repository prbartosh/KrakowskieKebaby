from typing import List
from typing_extensions import Annotated
from fastapi import APIRouter, Depends, HTTPException, status # Added HTTPException, status
from app.models.User_Model import User, User_Pydantic, UserIn_Pydantic, UserPublic_Pydantic
from app.models.Role_Model import Role, Roles
from app.api.dependencies import get_current_user, oauth2_scheme
from app.core.security import get_password_hash
from app.core.validators import validate_email, validate_password
from app.services.user_service import get_user_by_name, get_user_by_id
from fastapi import APIRouter, Depends, HTTPException
from uuid import UUID
from os import environ

router = APIRouter(
    prefix='/secret',
    tags=['secret'],
    dependencies=[Depends(oauth2_scheme)],
)

# żeby utworzyć użytkownika admina, trzeba się potwierdzić hasłem, które jest zaszyte w naszym .env
# co poprawić:
#   - trzeba być zalogowanym jako konkretny użytkownik, którego username oraz password_hash muszą się zgadzać
#   - dodać captche
#   - najlepiej było by mieć 2fa auth jako autoryzcję do tej opracji 

@router.post('/create-admin/{secret_pass_hash}', response_model=User_Pydantic)
async def create_admin_user(user: UserIn_Pydantic, secret_pass_hash: str):
    # aktualne hasło: mieszany-mieszany
    # hasło trzeba najpierw shashować za pomocą SHA256 i wysłać hash hasła
    if secret_pass_hash != f"{environ.get('SECRET_ADMIN_PASS')}":
        raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail="Not enough permissions")
    
    if await get_user_by_name(user.username): # Check for duplicate username
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail="Username already registered"
        )
    
    if not validate_email(user.email):
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Invalid email format"
        )
    
    if not validate_password(user.hashed_password):
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Password is not strong enough"
        )

    user_role = await Role.get_or_none(role=Roles.ADMIN)
    print(user_role)
    # sprawdzenie czy rola istenieje w bazie danych
    if not user_role:
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail="Default user role not found"
        )

    user_obj = User(
        username=user.username, 
        hashed_password=get_password_hash(user.hashed_password),
        email=user.email,
        role=user_role
        )

    await user_obj.save()
    return await User_Pydantic.from_tortoise_orm(user_obj)
