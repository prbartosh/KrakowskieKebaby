from pydantic import BaseModel, ConfigDict, Field, field_validator, computed_field
from typing import Optional, List, Any
from decimal import Decimal

class MenuItemCreate(BaseModel):
    product_id: int
    price: Optional[Decimal] = Field(None, max_digits=10, decimal_places=2)
    is_available: bool = True
    tags: Optional[List[str]] = []

class MenuItemResponse(BaseModel):
    id: int
    category_id: int
    product_id: int
    product_name: Optional[str] = None
    price: Decimal
    is_available: bool
    tags: List[str] = []

    model_config = ConfigDict(from_attributes=True)

    @field_validator('tags', mode='before')
    @classmethod
    def serialize_tags(cls, v: Any) -> List[str]:
        if not v:
            return []
        # If it's already a list of strings
        if isinstance(v, list) and all(isinstance(item, str) for item in v):
            return v
        # If it's a list of Tag objects (or similar)
        # We assume the object has a 'name' attribute
        return [getattr(tag, 'name', str(tag)) for tag in v]