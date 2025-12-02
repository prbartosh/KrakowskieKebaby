from typing import List
from typing_extensions import Annotated
from fastapi import APIRouter, Depends, HTTPException
from app.models.User_Model import User, User_Pydantic, UserIn_Pydantic
from app.api.dependencies import get_password_hash, get_current_user, get_user_by_name
from tortoise.exceptions import DoesNotExist
from uuid import UUID


router = APIRouter(
    prefix='/users',
    tags=['users']
)

# it's /users/create
@router.post('/create', response_model=User_Pydantic)
async def create_user(user: UserIn_Pydantic):

    user_obj = User(
        username=user.username, 
        hashed_password=get_password_hash(user.hashed_password),
        email=user.email)
    await user_obj.save()
    return await User_Pydantic.from_tortoise_orm(user_obj)

@router.get('/me')
async def get_current_user(current_user: Annotated[User_Pydantic, Depends(get_current_user)]):
    return current_user

# @router.get("/users", response_model=List[User_Pydantic])
# async def get_users():
#     return await User_Pydantic.from_queryset(User.all())

@router.delete('/{user_id}')
async def delete_user(user_id: UUID):
    # find the user in the database
    try:
        user = await User.get(id=user_id)
    except DoesNotExist:
        raise HTTPException(status_code=404, detail="User not found")
        # what happend when user ID dont exist
    # call delete() method on it (await)
    await user.delete()

    return {"message": f"User id={user_id} successfully deleted."}


