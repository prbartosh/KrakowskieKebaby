from typing_extensions import Annotated
from fastapi import APIRouter, Depends, UploadFile, File, status, HTTPException
from app.models.Role_Model import Roles
from app.models.User_Model import User_Pydantic
from app.services import file_service, menu_item_service
from app.models.MenuItem_Model import MenuItem, MenuItem_Pydantic, MenuItemIn_Pydantic
from app.api.dependencies import RoleChecker, check_user_owns_menu_item, check_user_owns_category
from app.schemas.menu_item_schema import MenuItemCreate, MenuItemResponse

router = APIRouter(
    prefix='/menu-item',
    tags=["menu-item"],
    dependencies=[Depends(RoleChecker([Roles.ADMIN, Roles.OWNER]))]
)

# @router.get("/", status_code=status.HTTP_200_OK)
# async def get_menu_items():
#     """
#     Get all menu items.
#     """
#     pass

@router.post("/{category_id}", status_code=status.HTTP_201_CREATED, response_model=MenuItemResponse)
async def create_menu_item(
    item_data: MenuItemCreate,
    category_id: int = Depends(check_user_owns_category)
):
    return await menu_item_service.create_menu_item(category_id, item_data)
    

@router.get("/{menu_item_id}", status_code=status.HTTP_200_OK)
    

async def get_menu_item(menu_item_id: int = Depends(check_user_owns_menu_item)):
    

    """
    

    Get a specific menu item by ID.
    

    """
    

    pass
    


    

@router.put("/{menu_item_id}", status_code=status.HTTP_200_OK)
    

async def update_menu_item(menu_item_id: int = Depends(check_user_owns_menu_item)):
    

    """
    

    Update a menu item.
    

    """
    

    pass
    


    

@router.delete("/{menu_item_id}", status_code=status.HTTP_204_NO_CONTENT)
    

async def delete_menu_item(menu_item_id: int = Depends(check_user_owns_menu_item)):
    

    """
    

    Delete a menu item.
    

    """
    

    pass
    


    

@router.post("/{menu_item_id}/image", status_code=status.HTTP_200_OK)
    

async def upload_menu_item_image(
    

    file: UploadFile,
    

    menu_item_id: int = Depends(check_user_owns_menu_item),
    

):
    

    """
    

    Upload an image for a menu item.
    

    """
    

    pass
    
