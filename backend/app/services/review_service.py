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
from tortoise.functions import Avg, Count

async def update_kebab_rating(k_point_id: int):
    """
    Recalculates the average rating and review count for a KebabPoint
    and saves it to the database.
    """
    k_point = await k_point_service.get_k_point_obj_by_id(k_point_id)
    if not k_point:
        return

    stats = await Review.filter(kebab_point_id=k_point_id).annotate(
        avg_rating=Avg("general_stars"),
        count=Count("id")
    ).values("avg_rating", "count")

    if stats:
        k_point.average_rating = stats[0]["avg_rating"] or 0.0
        k_point.review_count = stats[0]["count"] or 0
    else:
        k_point.average_rating = 0.0
        k_point.review_count = 0
    
    await k_point.save()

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
    
    # Recalculate rating asynchronously (awaiting it here for simplicity/consistency)
    await update_kebab_rating(k_point_id)

    return new_review   