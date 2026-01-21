from typing_extensions import Annotated
from app.schemas.kebab_point import KebabPointCreate
from app.models.KebabPoint_Model import KebabPoint
from app.models.Address_Model import Address
from app.models import User, Brand, Menu
from app.api.dependencies import check_user_owns_kebab_point, get_current_user_obj
from fastapi import Depends, File, HTTPException, status
from app.schemas.review_schema import ReviewCreate
from app.services import k_point_service
from app.models import Review

async def create_review(
        k_point_id: Annotated[int, ()],
        user: Annotated[User, ()],
        review_data: Annotated[ReviewCreate, ()]
):
    k_point = await k_point_service.get_k_point_obj_by_id(k_point_id)
    if not k_point:
        raise k_point_service.kebab_not_fount

    new_review = await Review.create(
        **review_data.model_dump(),
        author=user,
        kebab_point=k_point,
    )

    return new_review   