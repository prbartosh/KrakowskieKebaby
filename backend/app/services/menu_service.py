from typing import Annotated, Optional
from fastapi import Depends, HTTPException, status
from app.models import Menu, Brand
from app.schemas.menu_schema import MenuCreate
from app.api.dependencies import check_user_owns_brand
from app.services import brand_service

async def create_menu(
        menu_data: Annotated[MenuCreate, ()], 
        brand_id: Annotated[int, Depends(check_user_owns_brand)]) -> Optional[Menu]:
    master_brand = await brand_service.get_brand_obj_by_id(brand_id)
    if not master_brand:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="kebab brand not found")
    
    new_menu = await Menu.create(
        **menu_data.model_dump(),
        brand=master_brand
    )

    return new_menu
