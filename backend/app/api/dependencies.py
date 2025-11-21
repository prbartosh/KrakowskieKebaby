# # TODO: tutaj dodać dependencies funckje do autoryzacji i dołączyć je do routerów endpointów
from typing_extensions import Annotated
from fastapi import Depends, APIRouter
from fastapi.security import OAuth2PasswordBearer, OAuth2PasswordRequestForm
from pwdlib import PasswordHash
from app.models.User_Model import User, UserIn_Pydantic, User_Pydantic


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
    user = decode_token(token)
    return user

async def get_user_by_name(username):
    user = await User.filter(username=username)
    return User_Pydantic.from_queryset(user)

async def authenticate_user(username: str, password: str) -> User | None:
    user = await User.get_or_none(username=username)
    if not user:
        return None
    if not verify_password(password, user.hashed_password):
        return None
    return user
