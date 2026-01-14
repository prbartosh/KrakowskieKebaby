from typing import Optional
from typing_extensions import Annotated
from fastapi import Depends, HTTPException, status
from app.models import Category, Menu
from app.schemas.category_schema import CategoryCreate
# from app.api.dependencies import chec


async def create_category(
        category_data: Annotated[CategoryCreate, ()],
        menu_id: Annotated[int, ()]) -> Optional[Category]:
    master_menu = await Menu.get_or_none(id=menu_id)
    if not master_menu:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="menu not found")

    if await Menu.exists(categories__name=category_data.name):
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="category already exists")
    
    new_category = await Category.create(
        **category_data.model_dump(),
        menu=master_menu
    )

    return new_category

async def delete_category(category_id: int) -> None:
    category = await Category.get_or_none(id=category_id)
    if not category:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Category not found")
    await category.delete()
