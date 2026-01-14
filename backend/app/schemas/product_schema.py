from pydantic import BaseModel, Field, ConfigDict
from typing import Optional, List
from uuid import UUID
from app import models
from app.schemas.brand import Brand_Pydantic

class ProductCreate(BaseModel):
    name: str
    description: str
    base_price: float
    is_active: bool = True

class Product(BaseModel):
    id: int
    name: str
    description: str
    base_price: float
    photo_url: Optional[str]
    is_active: bool
    brand: Brand_Pydantic

    model_config = ConfigDict(from_attributes=True)


    