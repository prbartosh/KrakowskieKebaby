from fastapi import Depends, APIRouter
from app.api import dependencies
from fastapi.security import OAuth2PasswordBearer
from pwdlib import PasswordHash
from ..dependencies import oauth_sheme

router = APIRouter(
    prefix='/kebab_points',
    tags=['kebab_points'],
    dependencies=[oauth_sheme]
)

@router.get('/closest')
async def get_closes_kebab_points():
     return {"closest kebabs": {
          "1": "Alibaba",
          "2": "Diamond",
          "3": "freedom",
          "4": "Khsamis"},
        }