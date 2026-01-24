from typing import Annotated, Optional, List
from fastapi import Depends, HTTPException, status
from app.models import Menu, Brand, KebabPoint
from app.schemas.menu_schema import MenuCreate, MenuUpdate
from app.services import brand_service

async def create_menu(
        menu_data: MenuCreate, 
        brand_id: int) -> Menu:
    master_brand = await brand_service.get_brand_obj_by_id(brand_id)
    if not master_brand:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Brand not found")
    
    new_menu = await Menu.create(
        **menu_data.model_dump(),
        brand=master_brand
    )

    # Auto-assign this menu to KebabPoints of this brand that have no menu
    await KebabPoint.filter(brand_id=brand_id, menu=None).update(menu_id=new_menu.id)

    # Return with prefetched (empty) categories for schema consistency if needed, 
    # but newly created won't have any.
    return new_menu

async def get_menu_by_id(menu_id: int) -> Menu:
    menu = await Menu.get_or_none(id=menu_id).prefetch_related('categories__menu_items__tags', 'brand')
    if not menu:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Menu not found")
    return menu

async def get_menus_by_brand(brand_id: int) -> List[Menu]:
    # Check if brand exists
    brand = await Brand.get_or_none(id=brand_id)
    if not brand:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Brand not found")
    
    menus = await Menu.filter(brand_id=brand_id).prefetch_related('categories__menu_items__tags')
    return menus

async def update_menu(menu_id: int, menu_data: MenuUpdate) -> Menu:
    menu = await get_menu_by_id(menu_id)
    
    updated = False
    if menu_data.name is not None:
        menu.name = menu_data.name
        updated = True
    
    if updated:
        await menu.save()
        
    return menu

async def delete_menu(menu_id: int):
    menu = await Menu.get_or_none(id=menu_id)
    if not menu:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Menu not found")
    await menu.delete()