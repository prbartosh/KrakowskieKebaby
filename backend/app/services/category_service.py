from typing import Optional
from typing_extensions import Annotated
from fastapi import Depends, HTTPException, status
from app.models import Category, Menu
from app.schemas.category_schema import CategoryCreate, CategoryUpdate

async def create_category(
        category_data: CategoryCreate,
        menu_id: int) -> Category:
    master_menu = await Menu.get_or_none(id=menu_id)
    if not master_menu:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Menu not found")

    # Check for duplicate name in the same menu?
    if await Category.exists(menu_id=menu_id, name=category_data.name):
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="Category with this name already exists in this menu")
    
    new_category = await Category.create(
        **category_data.model_dump(),
        menu=master_menu
    )
    # Prefetch (empty) menu_items for schema consistency
    await new_category.fetch_related('menu_items')
    
    return new_category

async def get_category_by_id(category_id: int) -> Category:
    # Prefetch menu_items and their tags
    category = await Category.get_or_none(id=category_id).prefetch_related('menu_items__tags')
    if not category:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Category not found")
    return category

async def update_category(category_id: int, category_data: CategoryUpdate) -> Category:
    category = await get_category_by_id(category_id)
    
    if category_data.name is not None:
        # Check for duplicates if name is changing
        if category.name != category_data.name:
             if await Category.exists(menu_id=category.menu_id, name=category_data.name):
                 raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="Category with this name already exists in this menu")
             category.name = category_data.name

    await category.save()
    # Refresh to ensure relations
    await category.fetch_related('menu_items__tags')
    return category

async def delete_category(category_id: int) -> None:
    category = await Category.get_or_none(id=category_id)
    if not category:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Category not found")
    await category.delete()