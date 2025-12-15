from fastapi import Depends, APIRouter
from app.api import dependencies
from fastapi.security import OAuth2PasswordBearer
from pwdlib import PasswordHash
from app.models.User_Model import User
from app.models.KebabPoint_Model import KebabPoint # New import
from ..dependencies import oauth2_scheme, is_user_admin, is_user_owner, is_user_user, get_current_user
from app.schemas.kebab_point import KebabPointCreate, KebabPointResponse
from app.services import kebab_point_service

router = APIRouter(
    prefix='/kebab_points',
    tags=['kebab_points'],
    dependencies=[Depends(oauth2_scheme)]
)

@router.post('/', response_model=KebabPointResponse, dependencies=[Depends(is_user_owner)])
async def create_kebab_point(
    kebab_point_data: KebabPointCreate,
    current_user: User = Depends(get_current_user)):
    return await kebab_point_service.create_kebab_point(kebab_point_data, current_user)

@router.get('/')
async def get_all_kebab_points():
    pass

@router.get('/{kebab_point_id}')
async def get_kebab_point_by_id(kebab_point_id: int):
    pass

@router.put('/{kebab_point_id}')
async def update_kebab_point(kebab_point_id: int):
    pass

@router.delete('/{kebab_point_id}')
async def delete_kebab_point(kebab_point_id: int):
    pass

@router.get('/closest')
async def get_closes_kebab_points():
     return {"closest kebabs": {
          "1": "Alibaba",
          "2": "Diamond",
          "3": "freedom",
          "4": "Khsamis"},
        }