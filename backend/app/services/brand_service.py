from typing_extensions import Annotated
from fastapi import Depends, HTTPException, status
from app.models.Brand_Model import Brand
from app.schemas.brand import BrandCreate
from app.models.User_Model import User
from app.api.dependencies import get_current_user_obj
from uuid import UUID

async def create_brand(brand_data: BrandCreate, owner: User) -> Brand:
    if await Brand.exists(name=brand_data.name):
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Brand with this name already exists"
        )
    
    brand = await Brand.create(
        **brand_data.model_dump(),
    )
    await brand.owners.add(owner)
    await brand.fetch_related('owners')
    return brand

async def get_brand_obj_by_id(id: UUID) -> Brand | None:
    brand = await Brand.get_or_none(id=id)
    if brand:
        return brand
    return None


