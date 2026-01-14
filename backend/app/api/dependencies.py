from typing import Optional
from typing_extensions import Annotated
from fastapi import Depends, HTTPException, status
from fastapi.security import OAuth2PasswordBearer
from app.models.User_Model import User, User_Pydantic
from app.models.Role_Model import Role, Roles
from app.core import security
from app.services import user_service
from uuid import UUID

oauth2_scheme = OAuth2PasswordBearer(tokenUrl="/token")
credentials_exception = HTTPException(
        status_code=status.HTTP_401_UNAUTHORIZED,
        detail='Could not validate credentials',
        headers={'WWW-Authenticate': 'Bearer'},
    )

async def get_current_user(token: Annotated[str, Depends(oauth2_scheme)]) -> Optional[User_Pydantic]:
    token_data = security.decode_access_token(token)
    if token_data is None:
        raise credentials_exception
        
    user_pydantic = await user_service.get_user_by_name(username=token_data.username)
    if user_pydantic is None:
        raise credentials_exception
    
    print(type(user_pydantic))
    return user_pydantic

async def get_current_user_obj(token: Annotated[str, Depends(oauth2_scheme)]):
    token_data = security.decode_access_token(token)
    if token_data is None:
        raise credentials_exception

    user_obj = await user_service.get_user_obj_by_name(username=token_data.username)
    if user_obj is None:
        raise credentials_exception
    
    return user_obj

async def get_users_brands(current_user: Annotated[User, Depends(get_current_user_obj)]):
    brands = await current_user.brands
    return brands

async def check_user_owns_brand(
    brand_id: int,
    current_user: Annotated[User, Depends(get_current_user_obj)]
) -> int:
    if not await current_user.brands.filter(id=brand_id).exists():
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Access denied: User does not own this brand."
        )
    return brand_id

async def check_user_owns_product(
    product_id: int,
    current_user: Annotated[User, Depends(get_current_user_obj)]
) -> int:
    if not await current_user.brands.filter(products__id=product_id).exists():
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Access denied: User does not own the brand this product belongs to."
        )
    return product_id

async def check_user_owns_menu(
    menu_id: int,
    current_user: Annotated[User, Depends(get_current_user_obj)]
) -> int:
    if not await current_user.brands.filter(menu__id=menu_id).exists():
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Access denied: User does not own the brand this menu belongs to."
        )
    return menu_id

async def check_user_owns_category(
    category_id: int,
    current_user: Annotated[User, Depends(get_current_user_obj)]
) -> int:
    if not await current_user.brands.filter(menu__categories__id=category_id).exists():
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Access denied: User does not own the brand this category belongs to."
        )
    return category_id

async def check_user_owns_kebab_point(
    kebab_point_id: int,
    current_user: Annotated[User, Depends(get_current_user_obj)]
) -> int:
    if not await current_user.brands.filter(kebab_points__id=kebab_point_id).exists():
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Access denied: User does not own the brand this kebab point belongs to."
        )
    return kebab_point_id

async def check_user_owns_menu_item(
    menu_item_id: int,
    current_user: Annotated[User, Depends(get_current_user_obj)]
) -> int:
    if not await current_user.brands.filter(products__menu_items__id=menu_item_id).exists():
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Access denied: User does not own the brand this menu item belongs to."
        )
    return menu_item_id

# async def get_current_user_uuid(current_user_pydantic: Annotated[User_Pydantic, Depends(get_current_user)]) -> Optional(UUID):
#     if not current_user_pydantic:
#         raise HTTPException(
#             status_code=status.HTTP_400_BAD_REQUEST, detail="Current user not found in DB"
#         )
#     return current_user_pydantic.id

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