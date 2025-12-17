from fastapi import Depends, APIRouter, HTTPException
from app.models.Brand_Model import Brand
from ..dependencies import oauth2_scheme, is_user_admin, is_user_owner, is_user_user, get_current_user, get_current_user_obj, RoleChecker
from app.schemas.brand import BrandCreate, BrandResponse
from app.services import brand_service
from app.models.User_Model import User
from app.models.Role_Model import Roles

router = APIRouter(
    prefix='/brands',
    tags=['brands'],
    dependencies=[Depends(is_user_owner)]
)

@router.post('/', response_model=BrandResponse, dependencies=[Depends(is_user_owner)])
async def create_brand(
    brand_data: BrandCreate, 
    current_user: User = Depends(get_current_user_obj)
    ):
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

