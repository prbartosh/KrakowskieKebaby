from app.schemas.kebab_point import KebabPointCreate
from app.models.KebabPoint_Model import KebabPoint
from app.models.Address_Model import Address
from app.models.User_Model import User
from app.models.Brand_Model import Brand
from fastapi import HTTPException, status

async def create_kebab_point(data: KebabPointCreate, current_user: User):
    # check if user is owner of 
    brand = await Brand.get_or_none(id=data.brand_id)
    if not brand:
        raise HTTPException(status_code=404, detail="Brand not found")
    is_owner = await brand.owners.filter(id=current_user.id).exists()

    if not is_owner:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="You are not the owner of this brand"
            )

    address_data = data.address
    new_address = await Address.create(**address_data.model_dump())

    point_data = data.model_dump(exclude={"address"})

    new_kebab_point = await KebabPoint.create(
        **point_data,
        address=new_address
    )

    return new_kebab_point