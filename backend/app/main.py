from fastapi import FastAPI, Depends
from fastapi.security import OAuth2PasswordBearer, OAuth2PasswordRequestForm
from pwdlib import PasswordHash

import jwt
from tortoise.contrib.fastapi import register_tortoise
from typing import List
from typing_extensions import Annotated

from app.core.config import TORTOISE_ORM

from app.models.User_Model import User, User_Pydantic, UserIn_Pydantic



app = FastAPI(title="KebabFinder API")


register_tortoise(
    app,
    config=TORTOISE_ORM,
    generate_schemas=True,
    add_exception_handlers=True,
)


password_hash = PasswordHash.recommended()

oauth_scheme = OAuth2PasswordBearer(tokenUrl="/token")

def verify_password(plain_pass, hashed_pass):
    return password_hash.verify(plain_pass, hashed_pass)

def get_password_hash(password):
    return password_hash.hash(password)


@app.post('/token')
async def get_token(token: OAuth2PasswordRequestForm = Depends()):
    return {"access_token": token.username+'token'}

@app.post('/users', response_model=User_Pydantic)
async def create_user(user: UserIn_Pydantic):

    user_obj = User(
        username=user.username, 
        hashed_password=get_password_hash(user.hashed_password),
        email=user.email)
    await user_obj.save()
    return await User_Pydantic.from_tortoise_orm(user_obj)
