from typing import Optional
from typing_extensions import Annotated
from fastapi import Depends, APIRouter, HTTPException, status
from app.models.Brand_Model import Brand
from ..dependencies import get_current_user_obj, check_user_owns_brand
from ..dependencies import RoleChecker, is_user_admin
from app.schemas.brand import BrandCreate, BrandResponse
from app.services import brand_service, user_service
from app.models.User_Model import User
from app.models.Role_Model import Roles
from app.services import file_service
from fastapi import UploadFile, File
from uuid import UUID

router = APIRouter(
    prefix='/brands',
    tags=['brands'],
    dependencies=[Depends(RoleChecker([Roles.OWNER, Roles.ADMIN]))]
)

@router.post('/create', response_model=BrandResponse)
async def create_brand(brand_data: BrandCreate, current_user: User = Depends(get_current_user_obj)):
    return await brand_service.create_brand(brand_data, current_user)

@router.patch('/logo/add', response_model=str)
async def update_logo(
    file: UploadFile,
    brand_id: int = Depends(check_user_owns_brand)
):
    return await brand_service.update_logo(file, brand_id)
    
@router.delete("/logo/delete", response_model=str)
async def delete_logo(
    brand_id: int = Depends(check_user_owns_brand)
):
    return await brand_service.delete_logo(brand_id)

@router.get('/products')
async def get_brand_products(
    brand_id: int = Depends(check_user_owns_brand)
):
    return await brand_service.get_brand_products(id=brand_id)

# # endpoint dla każdego
# @router.get('/', dependencies=[Depends(RoleChecker([Roles.USER, Roles.OWNER, Roles.ADMIN]))])
# async def get_all_brands():
#     pass

# @router.get('/{brand_id}')
# async def get_brand_by_id(brand_id: int):
#     pass

# @router.put('/{brand_id}')
# async def update_brand(brand_id: int):
#     pass

# @router.delete('/{brand_id}')
# async def delete_brand(brand_id: int):
#     pass

