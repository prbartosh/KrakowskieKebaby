# # TODO: tutaj dodać dependencies funckje do autoryzacji i dołączyć je do routerów endpointów
import os
from typing_extensions import Annotated
from fastapi import Depends, HTTPException, status
from fastapi.security import OAuth2PasswordBearer, OAuth2PasswordRequestForm
from pwdlib import PasswordHash
from app.models.User_Model import User, UserIn_Pydantic, User_Pydantic
from app.schemas.token import *
import jwt
from jwt.exceptions import InvalidTokenError
from datetime import datetime, timedelta, timezone


oauth_scheme = OAuth2PasswordBearer(tokenUrl="/token")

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

async def get_current_user(token: Annotated[str, Depends(oauth_scheme)]):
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
    # # tutaj usunalem await
    user = await get_user_by_name(username=token_data.username)
    if user is None:
        raise credentials_exception
    print(user)
    return 'user'

async def get_user_by_name(username):
    user = await User.filter(username=username)
    x = User_Pydantic.from_queryset(user)
    print(x)
    return x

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
