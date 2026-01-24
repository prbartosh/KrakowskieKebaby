from typing import List
from typing_extensions import Annotated
from fastapi import APIRouter, Depends, status
from ..dependencies import is_user_user, is_user_owner, is_user_admin
from ..dependencies import check_user_owns_menu, check_user_owns_brand, check_user_owns_category
from app.services import menu_service, category_service
from app.schemas.menu_schema import MenuCreate, MenuUpdate, MenuResponse
from app.schemas.category_schema import CategoryCreate, CategoryUpdate, CategoryResponse
from app.models import Category


router = APIRouter(
    prefix='/menu',
    tags=['menu'],
    dependencies=[Depends(is_user_owner)]
)

@router.post('/add/{brand_id}', response_model=MenuResponse)
async def create_menu(
    menu_data: MenuCreate,
    brand_id: int = Depends(check_user_owns_brand)):
    return await menu_service.create_menu(menu_data, brand_id)

@router.get('/brand/{brand_id}/list', response_model=List[MenuResponse])
async def get_menus_by_brand(
    brand_id: int = Depends(check_user_owns_brand)):
    return await menu_service.get_menus_by_brand(brand_id)

@router.get('/{menu_id}', response_model=MenuResponse)
async def get_menu(
    menu_id: int = Depends(check_user_owns_menu)):
    return await menu_service.get_menu_by_id(menu_id)

@router.put('/{menu_id}', response_model=MenuResponse)
async def update_menu(
    menu_data: MenuUpdate,
    menu_id: int = Depends(check_user_owns_menu)):
    return await menu_service.update_menu(menu_id, menu_data)

@router.delete('/{menu_id}', status_code=status.HTTP_204_NO_CONTENT)
async def delete_menu(
    menu_id: int = Depends(check_user_owns_menu)):
    await menu_service.delete_menu(menu_id)

# Category endpoints
@router.post('/{menu_id}/categories', response_model=CategoryResponse)
async def create_category(
    category_data: CategoryCreate,
    menu_id: int = Depends(check_user_owns_menu)):
    return await category_service.create_category(category_data, menu_id)

@router.get('/categories/{category_id}', response_model=CategoryResponse)
async def get_category(
    category_id: int = Depends(check_user_owns_category)):
    return await category_service.get_category_by_id(category_id)

@router.put('/categories/{category_id}', response_model=CategoryResponse)
async def update_category(
    category_data: CategoryUpdate,
    category_id: int = Depends(check_user_owns_category)):
    return await category_service.update_category(category_id, category_data)

@router.delete('/categories/{category_id}', status_code=status.HTTP_204_NO_CONTENT)
async def delete_category(
    category_id: int = Depends(check_user_owns_category)):
    await category_service.delete_category(category_id)
    return None