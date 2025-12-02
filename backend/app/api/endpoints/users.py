from typing import List
from typing_extensions import Annotated
from fastapi import APIRouter, Depends, HTTPException, status # Added HTTPException, status
from app.models.User_Model import User, User_Pydantic, UserIn_Pydantic, UserPublic_Pydantic
from app.models.Role_Model import Role, Roles
from app.api.dependencies import get_password_hash, get_current_user, get_user_by_name
from app.api.dependencies import validate_email, validate_password, get_user_by_id
from fastapi import APIRouter, Depends, HTTPException
from uuid import UUID
from tortoise.exceptions import DoesNotExist


router = APIRouter(
    prefix='/users',
    tags=['users']
)

# it's /users/create
@router.post('/create', response_model=User_Pydantic)
async def create_user(user: UserIn_Pydantic):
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

    user_role = await Role.get_or_none(role=Roles.USER)
    print(user_role)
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

@router.get('/current')
async def get_current_user(current_user: Annotated[User_Pydantic, Depends(get_current_user)]):
    return current_user

@router.get('/{user_id}', response_model=UserPublic_Pydantic)
async def get_public_profile(user_id: UUID):
    user =  await get_user_by_id(user_id)
    if not user:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="User not found")
    
    return user


@router.delete('/{user_id}')
async def delete_user(user_id: UUID):
    # find the user in the database
    user = await get_user_by_id(user_id)
    if not user:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="User not found")
    
    await user.delete()

    return {"message": f"User id={user_id} successfully deleted."}


