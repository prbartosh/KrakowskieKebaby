from pydantic import BaseModel, Field, ConfigDict
from typing import Optional
from uuid import UUID
from app import models


class ReviewCreate(BaseModel):
    general_stars: int
    size_to_price_stars: Optional[int] = None
    description: Optional[str] = Field(None, max_length=516)

class ReviewPublic(BaseModel):
    id: int
    general_stars: int
    size_to_price_stars: Optional[int] = None
    description: Optional[str] = Field(None, max_length=516)
    author_id: UUID
    kebab_point_id: Optional[int] = None

    model_config = ConfigDict(from_attributes=True)
