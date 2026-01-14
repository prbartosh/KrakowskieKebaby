from typing_extensions import Annotated
from fastapi import APIRouter, Depends, status
from ..dependencies import is_user_user, is_user_owner, is_user_admin
from ..dependencies import check_user_owns_menu, check_user_owns_brand, check_user_owns_category
from app.services import menu_service, category_service
from app.schemas.menu_schema import MenuCreate
from app.schemas.category_schema import CategoryCreate
from app.models import Category


router = APIRouter(
    prefix='/menu',
    tags=['menu'],
    dependencies=[Depends(is_user_owner)]
)


@router.post('/add/{brand_id}')
async def create_menu(
    menu_data: MenuCreate,
    brand_id: int = Depends(check_user_owns_brand)):
    return await menu_service.create_menu(menu_data, brand_id)

@router.post('/{menu_id}/categories')
async def create_category(
    category_data: CategoryCreate,
    menu_id: int = Depends(check_user_owns_menu)):
    return await category_service.create_category(category_data, menu_id)

@router.delete('/categories/{category_id}', status_code=status.HTTP_204_NO_CONTENT)
async def delete_category(
    category_id: int = Depends(check_user_owns_category)):
    await category_service.delete_category(category_id)
    return None