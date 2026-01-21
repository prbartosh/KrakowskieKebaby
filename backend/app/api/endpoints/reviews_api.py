from typing import Annotated
from fastapi import Depends, APIRouter
from app.models.User_Model import User
from ..dependencies import oauth2_scheme
from ..dependencies import get_current_user_obj

from app.schemas.review_schema import ReviewCreate, ReviewPublic
from app.services import review_service

router = APIRouter(
    prefix='/reviews',
    tags=['reviews'],
    dependencies=[Depends(oauth2_scheme)]
)

@router.post('/{k_point_id}/add', response_model=ReviewPublic)
async def create_k_point_review(
        k_point_id: Annotated[int, ()], 
        user: Annotated[User, Depends(get_current_user_obj)], 
        review_data: Annotated[ReviewCreate, ()]):
   return await review_service.create_review(k_point_id, user, review_data)
