from typing import Annotated, List, Optional
from fastapi import Depends, APIRouter, File, UploadFile
from app.api import dependencies
from fastapi.security import OAuth2PasswordBearer
from pwdlib import PasswordHash
from app.models.User_Model import User
from app.models.KebabPoint_Model import KebabPoint # New import
from ..dependencies import oauth2_scheme, is_user_admin, is_user_owner, is_user_user, get_current_user
from ..dependencies import check_user_owns_kebab_point, check_user_owns_menu, get_current_user_obj
from app.schemas.kebab_point import KebabPointCreate, KebabPointUpdate, KebabPointResponse, KebabPointPhotoResponse
from app.schemas.address_schema import AddressResponse
from app.services import k_point_service
from app.schemas.review_schema import ReviewPublic

router = APIRouter(
    prefix='/kebab_points',
    tags=['kebab_points'],
    dependencies=[]
)

@router.post('/create', response_model=KebabPointResponse, dependencies=[Depends(is_user_owner)])
async def create_kebab_point(
    k_point_data: KebabPointCreate,
    current_user: User = Depends(get_current_user)):
    k_point = await k_point_service.create_k_point(k_point_data, current_user)
    # Ensure address is loaded (though it should be from creation)
    # Explicitly return response with empty photos list to avoid async relation issues
    return KebabPointResponse(
        id=k_point.id,
        name=k_point.name,
        opening_hours=k_point.opening_hours,
        phone_number=k_point.phone_number,
        brand_id=k_point.brand_id,
        menu_id=k_point.menu_id, # Can be None
        address=AddressResponse(
            id=k_point.address.id,
            city=k_point.address.city,
            street=k_point.address.street,
            postal_code=k_point.address.postal_code,
            latitude=k_point.address.latitude,
            longitude=k_point.address.longitude
        ),
        photos=[],
        tags=[] # Initially empty as relations aren't loaded
    )

@router.get('/', response_model=list[KebabPointResponse])
async def get_all_kebab_points():
    return await k_point_service.get_all_k_points()

@router.get('/me/list', response_model=list[KebabPointResponse], dependencies=[Depends(is_user_owner)])
async def get_all_my_kebab_point(curr_user: Annotated[User, Depends(get_current_user_obj)]):
    return await k_point_service.get_all_users_k_points(curr_user)

@router.get('/{kebab_point_id}/details', response_model=KebabPointResponse)
async def get_kebab_point_details(kebab_point_id: int):
    """Public endpoint to get details of a kebab point"""
    point = await k_point_service.get_k_point_obj_by_id(kebab_point_id)
    return point

@router.get('/{kebab_point_id}', response_model=KebabPointResponse)
async def get_kebab_point_by_id(k_point_id: Annotated[int, Depends(check_user_owns_kebab_point)]):
    """Owner endpoint to get details of their own kebab point"""
    return await k_point_service.get_k_point_obj_by_id(k_point_id)

@router.put('/{kebab_point_id}', response_model=KebabPointResponse)
async def update_kebab_point(
    k_point_id: Annotated[int, Depends(check_user_owns_kebab_point)],
    k_point_data: KebabPointUpdate):
    return await k_point_service.update_k_point(k_point_id, k_point_data)
    

@router.delete('/{kebab_point_id}', status_code=204)
async def delete_kebab_point(kebab_point_id: Annotated[int, Depends(check_user_owns_kebab_point)]):
    await k_point_service.delete_k_point(kebab_point_id)

@router.post('/{kebab_point_id}/{menu_id}/add')
async def add_menu_to_k_point(
    kebab_point_id: Annotated[int, Depends(check_user_owns_kebab_point)],
    menu_id: Annotated[int, Depends(check_user_owns_menu)]
):
    return await k_point_service.add_or_update_menu_to_k_point(menu_id, kebab_point_id)

@router.post('/{kebab_point_id}/photos', response_model=KebabPointPhotoResponse)
async def add_photo(
    file: UploadFile = File(...),
    kebab_point_id: int = Depends(check_user_owns_kebab_point)
):
    return await k_point_service.add_photo(kebab_point_id, file)

@router.delete('/{kebab_point_id}/photos/{photo_id}', status_code=204)
async def delete_photo(
    photo_id: int,
    kebab_point_id: int = Depends(check_user_owns_kebab_point)
):
    await k_point_service.delete_photo(kebab_point_id, photo_id)

@router.post(
        '/{kebab_point_id}/favorite/add', 
        dependencies=[Depends(is_user_user)],
        response_model=str)
async def add_k_point_to_favorite(
    kebab_point_id: Annotated[int, ()], 
    curr_user: Annotated[User, Depends(get_current_user_obj)]
    ):
    return await k_point_service.add_k_point_to_favorite(kebab_point_id, curr_user)

@router.delete(
        '/{kebab_point_id}/favorite/remove',
        dependencies=[Depends(is_user_user)],
        response_model=str
)
async def remove_k_point_from_favorite(
    kebab_point_id: Annotated[int, ()],
    curr_user: Annotated[User, Depends(get_current_user_obj)]
):
    return await k_point_service.remove_k_point_from_favorite(kebab_point_id=kebab_point_id, curr_user=curr_user)

@router.get(
    '/{kebab_point_id}/reviews',
    response_model=Optional[List[ReviewPublic]]
)
async def get_k_point_reviews(kebab_point_id: Annotated[int, ()]):
    return await k_point_service.get_k_point_reviews(kebab_point_id)