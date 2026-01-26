from typing import List, Optional, Union
from typing_extensions import Annotated
from app.schemas.kebab_point import KebabPointCreate, KebabPointUpdate
from app.models.KebabPoint_Model import KebabPoint
from app.models.Address_Model import Address
from app.models import User, Brand, Menu
from app.api.dependencies import check_user_owns_kebab_point, get_current_user_obj
from app.api.dependencies import check_user_owns_menu
from fastapi import Depends, File, HTTPException, status
from app.schemas.review_schema import ReviewPublic


from app.services import file_service

kebab_not_fount = HTTPException(
    status_code=status.HTTP_404_NOT_FOUND,
    detail="Kebab point not found"
)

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

    # Validate menu if provided
    if data.menu_id:
        menu = await Menu.get_or_none(id=data.menu_id)
        if not menu:
            raise HTTPException(status_code=404, detail="Menu not found")
        # Check if menu belongs to brand
        exists = await Menu.filter(id=data.menu_id, brand_id=data.brand_id).exists()
        if not exists:
             raise HTTPException(status_code=400, detail="Menu does not belong to the specified brand")

    new_address = await Address.create(**data.address.model_dump())

    point_data = data.model_dump(exclude={"address"})

    # If menu_id was not provided, try to find a default menu for the brand
    if not data.menu_id:
        default_menu = await Menu.filter(brand_id=data.brand_id).first()
        if default_menu:
            point_data['menu_id'] = default_menu.id

    new_kebab_point = await KebabPoint.create(
        **point_data,
        address=new_address
    )
    
    # Refresh to load default values or relations if needed
    return new_kebab_point

async def get_all_k_points() -> list[KebabPoint]:
    # Prefetch deeply to get tags and product names
    return await KebabPoint.all().prefetch_related(
        "address", 
        "photos", 
        "reviews", 
        "menu__categories__menu_items__tags",
        "menu__categories__menu_items__product"
    )

async def get_all_users_k_points(
    current_user: User) -> list[KebabPoint]:
    k_points = await KebabPoint.filter(brand__owners__id=current_user.id).prefetch_related(
        "address", 
        "photos",
        "menu__categories__menu_items__tags",
        "menu__categories__menu_items__product"
    )
    return k_points

async def get_k_point_obj_by_id(id: int) -> KebabPoint | None:
    k_point = await KebabPoint.get_or_none(id=id).prefetch_related(
        'address', 
        'photos', 
        'reviews', 
        'menu__categories__menu_items__tags',
        'menu__categories__menu_items__product'
    )
    return k_point

async def get_k_point_by_id(id: int) -> KebabPoint:
    k_point = await get_k_point_obj_by_id(id)
    if not k_point:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Kebab Point not found")
    return k_point

async def update_k_point(k_point_id: int, k_point_data: Union[KebabPointCreate, KebabPointUpdate]) -> KebabPoint:
    k_point = await get_k_point_obj_by_id(k_point_id)
    if not k_point:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Kebab Point not found")
    
    # Handle address update separately
    if k_point_data.address:
        await k_point.address.update_from_dict(k_point_data.address.model_dump())
        await k_point.address.save()

    # Handle Menu Update
    if k_point_data.menu_id is not None:
         # Check if menu exists and belongs to brand
         # We need k_point.brand_id. KebabPoint model has brand FK.
         # k_point.brand_id should be available.
         exists = await Menu.filter(id=k_point_data.menu_id, brand_id=k_point.brand_id).exists()
         if not exists:
             raise HTTPException(status_code=400, detail="Menu not found or does not belong to the Kebab Point's brand")

    # Update other fields
    k_point.update_from_dict(k_point_data.model_dump(exclude={"address"}, exclude_unset=True))
    await k_point.save()
    
    # Re-fetch to ensure everything is loaded
    return await get_k_point_by_id(k_point_id)

async def delete_k_point(k_point_id: int):
    k_point = await get_k_point_obj_by_id(k_point_id)
    if not k_point:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Kebab Point not found")
    await k_point.delete()

async def get_k_point_menu(k_point_id: int) -> Menu:
    k_point = await get_k_point_obj_by_id(k_point_id)
    if not k_point:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Kebab Point not found")
    
    # It is already prefetched in get_k_point_obj_by_id
    if not k_point.menu:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Kebab points does not have menu")
    
    return k_point.menu

from app.models.KebabPointPhoto_Model import KebabPointPhoto

async def add_photo(k_point_id: int, file: File) -> KebabPointPhoto:
    k_point = await get_k_point_obj_by_id(k_point_id)
    if not k_point:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Kebab Point not found")
    
    photo_url = await file_service.save_k_point_photo(file)
    photo = await KebabPointPhoto.create(url=photo_url, kebab_point=k_point)
    return photo

async def delete_photo(k_point_id: int, photo_id: int):
    photo = await KebabPointPhoto.get_or_none(id=photo_id, kebab_point_id=k_point_id)
    if not photo:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Photo not found")
    
    await file_service.delete_file(photo.url)
    await photo.delete()

async def add_k_point_to_favorite(
        kebab_point_id: Annotated[int, ()],
        curr_user: Annotated[User, ()]
) -> str:
    k_point = await KebabPoint.get_or_none(id=kebab_point_id)
    if not k_point:
         raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Kebab Point not found")
    await curr_user.favourites.add(k_point)
    return f"Kebab point {k_point.name} added to favorites"


async def remove_k_point_from_favorite(
        kebab_point_id: Annotated[int, ()],
        curr_user: Annotated[User, ()]
) -> str:
    k_point = await KebabPoint.get_or_none(id=kebab_point_id)
    if not k_point:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Kebab Point not found")
    
    await curr_user.favourites.remove(k_point)
    return f"Kebab point {k_point.name} removed from favorites"

async def get_k_point_reviews(
        kebab_point_id: Annotated[int, ()],
) -> Optional[List[ReviewPublic]]:
    k_point = await KebabPoint.get_or_none(id=kebab_point_id).prefetch_related('reviews')
    if not k_point:
        raise kebab_not_fount
    if not k_point.reviews:
        return None
    return await k_point.reviews

async def add_or_update_menu_to_k_point(
        menu_id: Annotated[int, (Depends(check_user_owns_menu))],
        k_point_id: Annotated[int, Depends(check_user_owns_kebab_point)]
):
    k_point = await get_k_point_obj_by_id(k_point_id)
    if not k_point:
        raise kebab_not_fount
    menu = await Menu.get_or_none(id=menu_id)
    if not menu:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Menu not found"
        )
    k_point.menu = menu
    await k_point.save()
    return k_point
