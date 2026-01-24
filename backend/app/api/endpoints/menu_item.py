from typing_extensions import Annotated
from typing import List
from fastapi import APIRouter, Depends, UploadFile, File, status, HTTPException
from app.models.Role_Model import Roles
from app.models.User_Model import User_Pydantic
from app.services import file_service, menu_item_service
from app.models.MenuItem_Model import MenuItem, MenuItem_Pydantic, MenuItemIn_Pydantic
from app.api.dependencies import RoleChecker, check_user_owns_menu_item, check_user_owns_category
from app.schemas.menu_item_schema import MenuItemCreate, MenuItemResponse
from app.schemas.tag_schema import TagResponse

router = APIRouter(
    prefix='/menu-item',
    tags=["menu-item"],
    dependencies=[Depends(RoleChecker([Roles.ADMIN, Roles.OWNER]))]
)

#

@router.get("/{menu_item_id}", response_model=MenuItemResponse)
async def get_menu_item(menu_item_id: int):
    return await menu_item_service.get_menu_item_by_id(menu_item_id)

@router.post("/{category_id}", status_code=status.HTTP_201_CREATED, response_model=MenuItemResponse)
async def create_menu_item(
    item_data: MenuItemCreate,
    category_id: int = Depends(check_user_owns_category)
):
    return await menu_item_service.create_menu_item(category_id, item_data)
    

@router.put("/{menu_item_id}", response_model=MenuItemResponse)
async def update_menu_item(
    item_data: MenuItemCreate,
    menu_item_id: int = Depends(check_user_owns_menu_item)
):
    """Update a menu item."""
    return await menu_item_service.update_menu_item(menu_item_id, item_data)

@router.delete("/{menu_item_id}", status_code=status.HTTP_204_NO_CONTENT)
async def delete_menu_item(menu_item_id: int = Depends(check_user_owns_menu_item)):
    """Delete a menu item."""
    await menu_item_service.delete_menu_item(menu_item_id)
    


@router.post("/{menu_item_id}/image", status_code=status.HTTP_200_OK)
async def upload_menu_item_image(
    file: UploadFile = File(...),
    menu_item_id: int = Depends(check_user_owns_menu_item),
):
    return await menu_item_service.upload_menu_item_image(menu_item_id, file)

@router.delete("/{menu_item_id}/tags/{tag_id}", status_code=status.HTTP_200_OK, response_model=MenuItemResponse)
async def delete_menu_item_tag(
    tag_id: int,
    menu_item_id: int = Depends(check_user_owns_menu_item)
):
    return await menu_item_service.delete_menu_item_tag(menu_item_id, tag_id)

@router.post("/{menu_item_id}/tags", status_code=status.HTTP_201_CREATED, response_model=MenuItemResponse)
async def add_menu_item_tag(
    tag_name: str,
    menu_item_id: int = Depends(check_user_owns_menu_item)
):
    return await menu_item_service.add_tag_to_menu_item(menu_item_id, tag_name)

@router.get("/{menu_item_id}/tags", response_model=List[TagResponse])
async def get_menu_item_tags(
    menu_item_id: int
):
    return await menu_item_service.get_menu_item_tags(menu_item_id)