from typing import Optional
from typing_extensions import Annotated
from fastapi import Depends, APIRouter, HTTPException, status
from app.models.Brand_Model import Brand
from ..dependencies import get_current_user_obj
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

@router.post('/', response_model=BrandResponse)
async def create_brand(brand_data: BrandCreate, current_user: User = Depends(get_current_user_obj)):
    return await brand_service.create_brand(brand_data, current_user)

@router.patch('/logo/add', response_model=str)
async def update_logo(
    file: UploadFile,
    brand_id: str
):
    current_brand = await brand_service.get_brand_obj_by_id(brand_id)
    if not current_brand:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="brand not found")
    
    new_logo_url = await file_service.save_brand_logo(file)

    if current_brand.logo_url:
        await file_service.delete_file(current_brand.logo_url)

    current_brand.logo_url = new_logo_url
    await current_brand.save()
    return new_logo_url
    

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

