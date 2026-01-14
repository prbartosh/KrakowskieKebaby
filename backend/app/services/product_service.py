from typing import List
from typing_extensions import Annotated
from fastapi import Depends, File, HTTPException, status
from app.schemas.product_schema import ProductCreate
from app.models import Product, Brand
from app.services import brand_service, file_service
from app.api.dependencies import get_users_brands

async def create_product(brand_id: int, product_in: ProductCreate):
    brand = await brand_service.get_brand_obj_by_id(brand_id)
    if not brand:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail=f"Brand with ID {brand_id} does not exits")
    

    product_obj = await Product.create(
        **product_in.model_dump(),
        brand=brand
    )
    # product_obj.brand.add(brand)

    return product_obj

async def get_products_obj_by_id(id: int) -> Product | None:
    product_obj = await Product.get_or_none(id=id)
    return product_obj

async def get_products_by_brand(brand_id: int) -> List[Product]:
    return await Product.filter(brand_id=brand_id).prefetch_related("brand")

async def update_photo(product_id: Product, file: File):
    product_obj = await get_products_obj_by_id(id=product_id)
    if not product_obj:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="products doesn't exists")
    
    new_photo_url = await file_service.save_product_photo(file)

    if product_obj.photo_url:
        await file_service.delete_file(product_obj.photo_url)

    product_obj.photo_url = new_photo_url
    await product_obj.save()
    return new_photo_url

async def delete_photo(product_id: int):
    product_obj = await get_products_obj_by_id(id=product_id)
    if not product_obj:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="products doesn't exists")
    if product_obj.photo_url:
        await file_service.delete_file(product_obj.photo_url)
        product_obj.photo_url = None
        await product_obj.save()
        return f"Deleted {product_obj.name} photo"
    return "no products photo"
    