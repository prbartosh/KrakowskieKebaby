from pydantic import BaseModel, Field, ConfigDict
from typing import Optional, List

class CategoryCreate(BaseModel):
    name: str = Field(min_length=1, max_length=255)

class CategoryResponse(BaseModel):
    id: int
    name: str
    menu_id: int

    model_config = ConfigDict(from_attributes=True)