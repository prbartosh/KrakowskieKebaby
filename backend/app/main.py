from fastapi import FastAPI, Depends
from fastapi.security import OAuth2PasswordBearer, OAuth2PasswordRequestForm


import jwt
from tortoise.contrib.fastapi import register_tortoise
from typing import List
from typing_extensions import Annotated

from app.core.config import TORTOISE_ORM

from app.models.User_Model import User, User_Pydantic, UserIn_Pydantic
from .api.endpoints import users
from .api.dependencies import oauth_scheme
# from .api.endpoints import kebab_points

app = FastAPI(title="KebabFinder API")
register_tortoise(
    app,
    config=TORTOISE_ORM,
    generate_schemas=True,
    add_exception_handlers=True,
)

app.include_router(users.router)
# app.include_router(kebab_points.router)

@app.post('/token')
async def get_token(token: Annotated[OAuth2PasswordRequestForm, Depends()]):
    return {"access_token": token.username+'token'}



@app.get('/kebab_points/closest')
async def get_closes_kebab_points(token: Annotated[str, Depends(oauth_scheme)]):
     return {"closest kebabs": {
          "1": "Alibaba",
          "2": "Diamond",
          "3": "freedom",
          "4": "Khsamis"},
        }


