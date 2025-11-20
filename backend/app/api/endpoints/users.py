from typing import List
from fastapi import APIRouter
from app.models.User_Model import User, User_Pydantic, UserIn_Pydantic
from pwdlib import PasswordHash

router = APIRouter(
    prefix='/users',
    tags=['users']
)

password_hash = PasswordHash.recommended()

def verify_password(plain_pass, hashed_pass):
    return password_hash.verify(plain_pass, hashed_pass)

def get_password_hash(password):
    return password_hash.hash(password)

# it's /users/create
@router.post('/create', response_model=User_Pydantic)
async def create_user(user: UserIn_Pydantic):

    user_obj = User(
        username=user.username, 
        hashed_password=get_password_hash(user.hashed_password),
        email=user.email)
    await user_obj.save()
    return await User_Pydantic.from_tortoise_orm(user_obj)


# @router.get("/users", response_model=List[User_Pydantic])
# async def get_users():
#     return await User_Pydantic.from_queryset(User.all())
