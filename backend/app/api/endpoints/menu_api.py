from fastapi import APIRouter, Depends
from ..dependencies import is_user_user, is_user_owner, is_user_admin
from app.services import menu_service
from app.schemas.menu_schema import MenuCreate

router = APIRouter(
    prefix='/menu',
    tags=['menu'],
    dependencies=[Depends(is_user_owner)]
)


@router.post('/add/{brand_id}')
async def create_menu(
    menu_data: MenuCreate,
    brand_id: int):
    return await menu_service.create_menu(menu_data, brand_id)