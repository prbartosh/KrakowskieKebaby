from fastapi import HTTPException, status
from app.models.Brand_Model import Brand
from app.schemas.brand import BrandCreate
from app.models.User_Model import User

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