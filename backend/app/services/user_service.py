from typing import List, Optional
from typing_extensions import Annotated
from uuid import UUID
from app.models.User_Model import User, User_Pydantic
from app.core.security import verify_password
from app.models.Role_Model import Role
from app.schemas.kebab_point import KebabPointResponse

async def get_user_by_name(username: str) -> Optional[User_Pydantic]:
    user = await User.get_or_none(username=username)
    if user:
        return await User_Pydantic.from_tortoise_orm(user)
    return None

async def get_user_obj_by_name(username: str) -> Optional[User]:
    user = await User.get_or_none(username=username)
    if user:
        return user
    return None

async def get_user_by_email(email: str) -> Optional[User]:
    """Check if user with given email exists."""
    user = await User.get_or_none(email=email)
    return user

async def get_user_by_id(id: UUID) -> Optional[User_Pydantic]:
    user_obj = await User.get_or_none(id=id)
    if user_obj:
        return user_obj
    return None

# return User_Pydantic or None
async def get_user_pydantic_by_id(id: UUID) -> Optional[User_Pydantic]:
    return User_Pydantic.from_tortoise_orm(get_user_by_id(id=id))

# return user's role
async def get_user_role(id: UUID) -> Optional[Role]:
    user_pydantic = get_user_pydantic_by_id(id=id)
    if not user_pydantic:
        return None
    if not user_pydantic.role:
        return None
    return user_pydantic.role


async def authenticate_user(username: str, password: str) -> User | None:
    user = await User.get_or_none(username=username)
    if not user:
        return None
    if not verify_password(password, user.hashed_password):
        return None
    return user

async def get_user_favorite_k_points(user: Annotated[User, ()]) -> Optional[List[KebabPointResponse]]:
    await user.fetch_related('favourites')
    if not user.favourites:
        return None
    return await user.favourites