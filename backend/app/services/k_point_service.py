from typing_extensions import Annotated
from app.schemas.kebab_point import KebabPointCreate
from app.models.KebabPoint_Model import KebabPoint
from app.models.Address_Model import Address
from app.models import User, Brand, Menu
from app.api.dependencies import check_user_owns_kebab_point, get_current_user_obj
from fastapi import Depends, File, HTTPException, status

from app.services import file_service

async def create_k_point(data: KebabPointCreate, current_user: User) -> KebabPoint:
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

    new_address = await Address.create(**data.address.model_dump())

    point_data = data.model_dump(exclude={"address"})

    new_kebab_point = await KebabPoint.create(
        **point_data,
        address=new_address
    )

    return new_kebab_point

async def get_all_k_points() -> list[KebabPoint]:
    return await KebabPoint.all().prefetch_related("address")

async def get_all_users_k_points(
    current_user: User) -> list[KebabPoint]:
    k_points = await KebabPoint.filter(brand__owners__id=current_user.id)
    return k_points

async def get_k_point_obj_by_id(id: int) -> KebabPoint | None:
    k_point = await KebabPoint.get_or_none(id=id).prefetch_related('address')
    return k_point

async def get_k_point_by_id(id: int) -> KebabPoint:
    k_point = await get_k_point_obj_by_id(id)
    if not k_point:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Kebab Point not found")
    return k_point

async def update_k_point(k_point_data: KebabPointCreate, k_point_id: int) -> KebabPoint:
    k_point = await get_k_point_obj_by_id(k_point_id)
    if not k_point:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Kebab Point not found")
    
    # Handle address update separately
    if k_point_data.address:
        await k_point.address.update_from_dict(k_point_data.address.model_dump())
        await k_point.address.save()

    # Update other fields
    k_point.update_from_dict(k_point_data.model_dump(exclude={"address"}, exclude_unset=True))
    await k_point.save()
    return k_point

async def delete_k_point(k_point_id: int):
    k_point = await get_k_point_obj_by_id(k_point_id)
    if not k_point:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Kebab Point not found")
    await k_point.delete()

async def get_k_point_menu(k_point_id: int) -> Menu:
    k_point = await get_k_point_obj_by_id(k_point_id)
    if not k_point:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Kebab Point not found")
    
    k_point.fetch_related('menu')
    if not k_point.menu:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Kebab points does not have menu")
    
        
    menu = k_point.menu
    return menu

# TODO: kebab_point photo add/update/delete
async def update_photo(file: File, k_point_id: Annotated[int, Depends(check_user_owns_kebab_point)]) -> str:
    current_k_point = await get_k_point_obj_by_id(k_point_id)
    if not current_k_point:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="kebab point not found")
    
    new_photo_url = await file_service.save_k_point_photo(file)

    if current_k_point.photo_url:
        await file_service.delete_file(current_k_point.photo_url)
    
    current_k_point.photo_url = new_photo_url
    await current_k_point.save()
    return new_photo_url

async def delete_logo(k_point_id: Annotated[int, ()]):
    k_point = await get_k_point_obj_by_id(k_point_id)
    if not k_point:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="kebab point doesn't exits")
    if k_point.photo_url:
        await file_service.delete_file(k_point.photo_url)
        k_point.photo_url = None
        await k_point.save()
        return f"Deleted {k_point.name} photo"
    return "No Kebab Point photo"