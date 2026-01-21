from pydantic import BaseModel, Field, ConfigDict
from typing import Optional
from uuid import UUID
from app import models


class ReviewCreate(BaseModel):
    general_stars: int
    description: Optional[str] = Field(max_length=516)