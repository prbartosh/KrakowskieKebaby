from typing import Optional
from typing_extensions import Annotated
from fastapi import Depends, HTTPException, status
from fastapi.security import OAuth2PasswordBearer
from app.models.User_Model import User, User_Pydantic
from app.models.Role_Model import Role, Roles
from app.core import security
from app.services import user_service

oauth2_scheme = OAuth2PasswordBearer(tokenUrl="/token")

async def get_current_user(token: Annotated[str, Depends(oauth2_scheme)]) -> Optional[User_Pydantic]:
    credentials_exception = HTTPException(
        status_code=status.HTTP_401_UNAUTHORIZED,
        detail='Could not validate credentials',
        headers={'WWW-Authenticate': 'Bearer'},
    )
    
    token_data = security.decode_access_token(token)
    if token_data is None:
        raise credentials_exception
        
    user = await user_service.get_user_by_name(username=token_data.username)
    if user is None:
        raise credentials_exception
        
    return user

async def get_current_user_role(current_user_pydantic: Annotated[User_Pydantic, Depends(get_current_user)]) -> Optional[Role]:
    current_user = await User.get_or_none(id=current_user_pydantic.id).prefetch_related('role')
    if not current_user:
        return None
    if not current_user.role:
        return None
    return current_user.role

class RoleChecker:
    def __init__(self, allowed_roles: list[Roles]):
        self.allowed_roles = allowed_roles

    def __call__(self, current_user_role: Optional[Role] = Depends(get_current_user_role)) -> bool:
        if not current_user_role or current_user_role.role not in self.allowed_roles:
            raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail="Not enough permissions")
        return True

is_user_admin = RoleChecker([Roles.ADMIN])
is_user_owner = RoleChecker([Roles.OWNER])
is_user_user = RoleChecker([Roles.USER])