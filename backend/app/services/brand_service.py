from typing_extensions import Annotated
from fastapi import Depends, File, HTTPException, status
from app.models.Brand_Model import Brand
from app.schemas.brand import BrandCreate
from app.models.User_Model import User
from app.api.dependencies import get_current_user_obj, check_user_owns_brand
from app.services import file_service

async def create_brand(brand_data: BrandCreate, owner: User) -> Brand:
    if await Brand.exists(name=brand_data.name):
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Brand with this name already exists"
        ) 
    
    if not owner or not owner.id:
        raise HTTPException(
            status.HTTP_400_BAD_REQUEST, detail=f"User {owner} not found"
        )
    
    brand = await Brand.create(
        **brand_data.model_dump(),
    )
    
    await brand.owners.add(owner)
    await brand.fetch_related('owners')
    return brand

async def brand_exists(brand_id: int) -> bool:
    return Brand.exists(id=brand_id)

async def get_all_brands() -> list[Brand]:
    return await Brand.all().prefetch_related('owners')

async def get_brand_obj_by_id(id: int) -> Brand | None:
    brand = await Brand.get_or_none(id=id).prefetch_related('owners')
    if brand:
        return brand
    return None

async def update_brand(brand_id: int, brand_data: BrandCreate) -> Brand:
    brand = await get_brand_obj_by_id(brand_id)
    if not brand:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Brand not found")
    
    brand.update_from_dict(brand_data.model_dump(exclude_unset=True))
    await brand.save()
    return brand

async def delete_brand(brand_id: int):
    brand = await get_brand_obj_by_id(brand_id)
    if not brand:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Brand not found")
    await brand.delete()


async def get_brand_products(id: Annotated[int, Depends(check_user_owns_brand)]):
    brand = await get_brand_obj_by_id(id)
    if not brand:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="Brand doesn't exits")
    products = await brand.products
    return products

async def update_logo(file: File, brand_id: int) -> str:
    current_brand = await get_brand_obj_by_id(brand_id)
    if not current_brand:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="brand not found")
    
    new_logo_url = await file_service.save_brand_logo(file)

    if current_brand.logo_url:
        await file_service.delete_file(current_brand.logo_url)

    current_brand.logo_url = new_logo_url
    await current_brand.save()
    return new_logo_url

async def delete_logo(brand_id: int):
    brand = await get_brand_obj_by_id(brand_id)
    if not brand:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="Brand doesn't exits")
    if brand.logo_url:
        await file_service.delete_file(brand.logo_url)
        brand.logo_url = None
        await brand.save()
        return f"Deleted {brand.name} logo"
    return "No Brand logo"

