from typing import List, Optional
from typing_extensions import Annotated
from fastapi import Depends, APIRouter, HTTPException, UploadFile, File, status
from app.models.Brand_Model import Brand
from app.api.dependencies import get_current_user_obj, check_user_owns_brand
from app.api.dependencies import RoleChecker, is_user_admin, is_user_owner
from app.schemas.brand_schema import BrandCreate, BrandResponse
from app.services import brand_service, user_service
from app.models.User_Model import User
from app.models.Role_Model import Roles
from uuid import UUID

router = APIRouter(
    prefix='/brands',
    tags=['brands']
)

# public endpoints

@router.get('/', response_model=List[BrandResponse])
async def get_all_brands():
    return await brand_service.get_all_brands()

@router.get('/{brand_id}', response_model=BrandResponse)
async def get_brand_by_id(brand_id: int):
    brand = await brand_service.get_brand_obj_by_id(brand_id)
    if not brand:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Brand not found")
    return brand

@router.get('/{brand_id}/products')
async def get_brand_products(brand_id: int = Depends(check_user_owns_brand)):
    brand = await brand_service.get_brand_obj_by_id(brand_id)
    if not brand:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Brand not found")
    return await brand.products

@router.get('/{brand_id}/kebab_points')
async def get_brand_kebab_points(brand_id: int = Depends(check_user_owns_brand)):
    brand = await brand_service.get_brand_obj_by_id(brand_id)
    if not brand:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Brand not found")
    return await brand.kebab_points

# for owners/admins

@router.get('/me/list', dependencies=[Depends(is_user_owner)])
async def get_my_brands(
    current_user: User = Depends(get_current_user_obj)
):
    brands = await current_user.brands
    return brands

@router.post('/create', response_model=BrandResponse, dependencies=[Depends(is_user_owner)])
async def create_brand(
    brand_data: BrandCreate, 
    current_user: User = Depends(get_current_user_obj)
):
    return await brand_service.create_brand(brand_data, current_user)

@router.post('/create/{user_id}', response_model=BrandResponse, dependencies=[Depends(is_user_admin)])
async def create_brand_for_user(
    user_id: UUID,
    brand_data: BrandCreate
):
    target_user = await user_service.get_user_by_id(user_id)
    if not target_user:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="User not found")

    # sprawdzanie roli bez polegania na user service
    await target_user.fetch_related('role')
    if not target_user.role or target_user.role.role != Roles.OWNER:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST, 
            detail="Target user does not have OWNER role"
        )
    
    return await brand_service.create_brand(brand_data, target_user)

@router.put('/{brand_id}', response_model=BrandResponse)
async def update_brand(
    brand_data: BrandCreate,
    brand_id: int = Depends(check_user_owns_brand)
):
    return await brand_service.update_brand(brand_id, brand_data)

@router.delete('/{brand_id}')
async def delete_brand(
    brand_id: int = Depends(check_user_owns_brand)
):
    await brand_service.delete_brand(brand_id)
    return {"detail": "Brand deleted successfully"}

# --- Logo Management ---

@router.patch("/{brand_id}/logo", response_model=str)
async def upload_logo(
    file: UploadFile = File(...),
    brand_id: int = Depends(check_user_owns_brand)
):
    return await brand_service.update_logo(file, brand_id)
    

@router.delete("/logo/delete", response_model=str)
async def delete_logo(
    brand_id: int = Depends(check_user_owns_brand)
):
    return await brand_service.delete_logo(brand_id)