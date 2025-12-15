from app.models.Brand_Model import Brand
from app.schemas.brand import BrandCreate
from app.models.User_Model import User

async def create_brand(brand_data: BrandCreate, owner: User) -> Brand:
    brand = await Brand.create(
        **brand_data.model_dump(),
    )
    await brand.owner.add(owner)
    return brand
