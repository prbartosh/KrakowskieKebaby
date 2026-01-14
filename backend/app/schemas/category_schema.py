from pydantic import BaseModel, Field
from typing import Optional, List
from uuid import UUID

from app.models import Category

class CategoryCreate(BaseModel):
    name: str = Field(min_length=1, max_length=255)

# class CategoryResponse(BaseModel):
#     id: int
#     name: str = Field(min_length=1, max_length=255)
