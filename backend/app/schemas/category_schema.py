from pydantic import BaseModel, Field, ConfigDict
from typing import Optional, List
from app.schemas.menu_item_schema import MenuItemResponse

class CategoryCreate(BaseModel):
    name: str = Field(min_length=1, max_length=255)

class CategoryUpdate(BaseModel):
    name: Optional[str] = Field(None, min_length=1, max_length=255)

class CategoryResponse(BaseModel):
    id: int
    name: str
    menu_id: int
    menu_items: List[MenuItemResponse] = []

    model_config = ConfigDict(from_attributes=True)
