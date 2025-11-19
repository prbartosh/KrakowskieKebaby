from fastapi import FastAPI, Depends
from fastapi.security import OAuth2PasswordBearer, OAuth2PasswordRequestForm


import jwt
from tortoise.contrib.fastapi import register_tortoise
from typing import List
from typing_extensions import Annotated

from app.core.config import TORTOISE_ORM

from app.models.User_Model import User, User_Pydantic, UserIn_Pydantic
from .api.endpoints import users


app = FastAPI(title="KebabFinder API")
app.include_router(users.router)


register_tortoise(
    app,
    config=TORTOISE_ORM,
    generate_schemas=True,
    add_exception_handlers=True,
)

oauth_scheme = OAuth2PasswordBearer(tokenUrl="/token")




@app.post('/token')
async def get_token(token: OAuth2PasswordRequestForm = Depends()):
    return {"access_token": token.username+'token'}


