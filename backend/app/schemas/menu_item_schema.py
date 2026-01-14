from pydantic import BaseModel, ConfigDict, Field
from typing import Optional
from decimal import Decimal

class MenuItemCreate(BaseModel):
    product_id: int
    price: Decimal = Field(max_digits=10, decimal_places=2)
    is_available: bool = True

class MenuItemResponse(BaseModel):
    id: int
    category_id: int
    product_id: int
    price: Decimal
    is_available: bool

    model_config = ConfigDict(from_attributes=True)
