from fastapi import FastAPI, Depends
from fastapi.security import OAuth2PasswordBearer, OAuth2PasswordRequestForm

from tortoise.contrib.fastapi import register_tortoise
from tortoise.contrib.pydantic import pydantic_model_creator

from typing import List
from typing_extensions import Annotated

from app.core.config import TORTOISE_ORM
from app.models.User import User
# from app.models.Role import Role


app = FastAPI(title="KebabFinder API")


register_tortoise(
    app,
    config=TORTOISE_ORM,
    generate_schemas=True,
    add_exception_handlers=True,
)

oauth_scheme = OAuth2PasswordBearer(tokenUrl="/token")

@app.post('/hello')
def hello():
    return {"message": "hello"}

