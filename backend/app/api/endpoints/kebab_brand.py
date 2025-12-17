from typing import Optional
from fastapi import Depends, APIRouter, HTTPException
from app.models.Brand_Model import Brand
from ..dependencies import get_current_user_obj
from ..dependencies import RoleChecker, is_user_admin
from app.schemas.brand import BrandCreate, BrandResponse
from app.services import brand_service, user_service
from app.models.User_Model import User
from app.models.Role_Model import Roles

router = APIRouter(
    prefix='/brands',
    tags=['brands'],
    dependencies=[Depends(RoleChecker([Roles.OWNER, Roles.ADMIN]))]
)

@router.post('/', response_model=BrandResponse)
@router.post('/{user-id}', response_model=BrandResponse)
async def create_brand(
    user_id: str | None,
    brand_data: BrandCreate, 
    current_user: User = Depends(get_current_user_obj)
    ):
    # jeśli podany user-id, admin może przypisać branda do konkretnego usera, które jest ownerem
    if user_id and is_user_admin and user_service.get_user_role(user_id) == Roles.OWNER:
        return await brand_service.create_brand(brand_data, user_service.get_user_by_id(user_id))
    return await brand_service.create_brand(brand_data, current_user)

# endpoint dla każdego
@router.get('/', dependencies=[Depends(RoleChecker([Roles.USER, Roles.OWNER, Roles.ADMIN]))])
async def get_all_brands():
    pass

@router.get('/{brand_id}')
async def get_brand_by_id(brand_id: int):
    pass

@router.put('/{brand_id}')
async def update_brand(brand_id: int):
    pass

@router.delete('/{brand_id}')
async def delete_brand(brand_id: int):
    pass

