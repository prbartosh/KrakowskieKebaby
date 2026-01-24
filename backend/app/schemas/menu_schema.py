from pydantic import BaseModel, Field, ConfigDict
from typing import Optional, List
from app.schemas.category_schema import CategoryResponse

class MenuCreate(BaseModel):
    name: str = Field(min_length=1, max_length=255)

class MenuUpdate(BaseModel):
    name: Optional[str] = Field(None, min_length=1, max_length=255)

class MenuResponse(BaseModel):
    id: int
    name: str
    brand_id: int
    categories: List[CategoryResponse] = []

    model_config = ConfigDict(from_attributes=True)
