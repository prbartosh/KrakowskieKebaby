# # TODO: tutaj dodać dependencies funckje do autoryzacji i dołączyć je do routerów endpointów
import os
import re # Added this import
from typing import Optional
from typing_extensions import Annotated
from fastapi import Depends, HTTPException, status
from fastapi.security import OAuth2PasswordBearer, OAuth2PasswordRequestForm
from pwdlib import PasswordHash
from app.models.User_Model import User, UserIn_Pydantic, User_Pydantic
from app.models.Role_Model import Role # New import
from app.schemas.token import *
import jwt
from jwt.exceptions import InvalidTokenError
from datetime import datetime, timedelta, timezone
from uuid import UUID


oauth2_scheme = OAuth2PasswordBearer(tokenUrl="/token")

password_hash = PasswordHash.recommended()

def verify_password(password, hashed_password):
    return password_hash.verify(password, hashed_password)

def get_password_hash(password):
    return password_hash.hash(password)

def decode_token(token):
    return UserIn_Pydantic(
        username=token+"fakedecoded",
        hashed_password=token+"fake_hash",
        email=token+"fake@email.com")

async def get_current_user(token: Annotated[str, Depends(oauth2_scheme)]) -> Optional[User_Pydantic]:
    credentials_exception = HTTPException(
        status_code=status.HTTP_401_UNAUTHORIZED,
        detail='Could not validate await credentials',
        headers={'WWW-Authenticate': 'Bearer'},
    )
    try:
        payload = jwt.decode(token, os.getenv('SECRET_KEY'), algorithms=[os.getenv('ALGORITHM')])
        username = payload.get("sub")
        if username is None:
            raise credentials_exception
        token_data = TokenData(username=username)
    except InvalidTokenError:
        raise credentials_exception
    user = await get_user_by_name(username=token_data.username)
    if user is None:
        raise credentials_exception
    print(type(user))
    return user

async def get_user_by_name(username: str) -> Optional[User_Pydantic]:
    user = await User.get_or_none(username=username)
    if user:
        return await User_Pydantic.from_tortoise_orm(user)
    return None

async def get_user_by_id(id: UUID) -> Optional[User_Pydantic]:
    user = await User.get_or_none(id=id)
    if user:
        return user
    return None

async def get_current_user_role(current_user_pydantic: Annotated[User_Pydantic, Depends(get_current_user)]) -> Optional[Role]:
    current_user = await User.get_or_none(id=current_user_pydantic.id).prefetch_related('role')
    if not current_user: # Added this check
        return None
    if not current_user.role:
        return None
    print(type(current_user.role))
    return current_user.role

async def authenticate_user(username: str, password: str) -> User | None:
    user = await User.get_or_none(username=username)
    if not user:
        return None
    if not verify_password(password, user.hashed_password):
        return None
    return user

def create_access_token(data: dict, expires_delta: timedelta | None = None):
    to_encode = data.copy()
    if expires_delta:
        expire = datetime.now(timezone.utc) + expires_delta
    else:
        expire = datetime.now(timezone.utc) + timedelta(minutes=15)
    to_encode.update({"exp": expire})
    encoded_jwt = jwt.encode(to_encode, os.getenv('SECRET_KEY'), algorithm=os.getenv('ALGORITHM'))
    return encoded_jwt

def validate_email(email: str) -> bool:
    # TODO: sprawdzić czy przypadkiem email nie jest zajęty
    email_regex = r"^[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}$"
    return re.match(email_regex, email) is not None    

def validate_password(password: str) -> bool:
    # 12 znaków minimum
    if len(password) < 12:
        return False
    # zawiera wielką literę
    if not any(char.isupper() for char in password):
        return False
    # zawiera małą literę
    if not any(char.islower() for char in password):
        return False
    # zawiera cyfry
    if not any(char.isdigit() for char in password):
        return False
    
    return True

