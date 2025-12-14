from typing_extensions import Annotated
from fastapi import APIRouter, Depends, UploadFile, File, status, HTTPException
from app.api.dependencies import RoleChecker, get_current_user_obj
from app.models.Role_Model import Roles
from app.models.User_Model import User_Pydantic
from app.services import file_service
from app.models.MenuItem_Model import MenuItem

# TODO: create these Pydantic models in MenuItem_Model.py
# from app.models.MenuItem_Model import MenuItem_Pydantic, MenuItemIn_Pydantic

router = APIRouter(
    prefix='/menu-item',
    tags=["menu-item"],
    dependencies=[Depends(RoleChecker([Roles.ADMIN, Roles.OWNER]))]
)

@router.get("/", status_code=status.HTTP_200_OK)
async def get_menu_items():
    """
    Get all menu items.
    """
    pass

@router.post("/", status_code=status.HTTP_201_CREATED)
async def create_menu_item():
    """
    Create a new menu item.
    """
    pass

@router.get("/{menu_item_id}", status_code=status.HTTP_200_OK)
async def get_menu_item(menu_item_id: int):
    """
    Get a specific menu item by ID.
    """
    pass

@router.put("/{menu_item_id}", status_code=status.HTTP_200_OK)
async def update_menu_item(menu_item_id: int):
    """
    Update a menu item.
    """
    pass

@router.delete("/{menu_item_id}", status_code=status.HTTP_204_NO_CONTENT)
async def delete_menu_item(menu_item_id: int):
    """
    Delete a menu item.
    """
    pass

@router.post("/{menu_item_id}/image", status_code=status.HTTP_200_OK)
async def upload_menu_item_image(
    menu_item_id: int,
    file: UploadFile = File(...)
):
    """
    Upload an image for a menu item.
    """
    pass