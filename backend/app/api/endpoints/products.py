from typing import List
from typing_extensions import Annotated
from fastapi import Depends, APIRouter, HTTPException, status
from app.models import Product, Brand
from ..dependencies import RoleChecker, get_users_brands, is_user_admin, check_user_owns_brand, check_user_owns_product
from app.schemas.product_schema import ProductCreate, Product as ProductSchema
from app.models.Role_Model import Roles
from app.services import file_service, product_service
from fastapi import UploadFile, File


router = APIRouter(
    prefix='/products',
    tags=['products'],
    dependencies=[Depends(RoleChecker([Roles.OWNER, Roles.ADMIN]))]
)

@router.post(path="/add")
async def add_product_to_brand(
    product_in: ProductCreate,
    brand_id: int = Depends(check_user_owns_brand)
):
    return await product_service.create_product(brand_id=brand_id, product_in=product_in)

@router.get(path="/all", response_model=List[ProductSchema])
async def get_all_products(
    brand_id: int = Depends(check_user_owns_brand)
):
    return await product_service.get_products_by_brand(brand_id=brand_id)

@router.patch(path="/photo/add")
async def update_product_photo(
    file: UploadFile,
    product_id: int = Depends(check_user_owns_product)
):
    return await product_service.update_photo(product_id, file)

@router.delete(path="/photo/delete")
async def delete_product_photo(
    product_id: int = Depends(check_user_owns_product)
):
    return await product_service.delete_photo(product_id)