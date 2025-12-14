from typing import Optional
from uuid import UUID
from app.models.User_Model import User, User_Pydantic
from app.core.security import verify_password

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

async def get_user_by_id(id: UUID) -> Optional[User_Pydantic]:
    user_obj = await User.get_or_none(id=id)
    if user_obj:
        return user_obj
    return None


async def authenticate_user(username: str, password: str) -> User | None:
    user = await User.get_or_none(username=username)
    if not user:
        return None
    if not verify_password(password, user.hashed_password):
        return None
    return user
