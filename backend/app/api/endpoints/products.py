from typing import List
from typing_extensions import Annotated
from fastapi import Depends, APIRouter, HTTPException, status
from app.models import Product, Brand
from ..dependencies import RoleChecker, get_users_brands, is_user_admin
from app.schemas.product_schema import ProductCreate
from app.models.Role_Model import Roles
from app.services import file_service, product_service
from fastapi import UploadFile, File


router = APIRouter(
    prefix='/products',
    tags=['products'],
    dependencies=[Depends(RoleChecker([Roles.OWNER, Roles.ADMIN]))]
)

@router.post(path="/add")
async def add_product_to_brand(brand_id: int, product_in: ProductCreate):
    return await product_service.create_product(brand_id=brand_id, product_in=product_in)

@router.patch(path="/photo/add")
async def update_product_photo(file: UploadFile, product_id: int):
    return await product_service.update_photo(product_id, file)

@router.delete(path="/photo/delete")
async def delete_product_photo(product_id: int):
    return await product_service.delete_photo(product_id)