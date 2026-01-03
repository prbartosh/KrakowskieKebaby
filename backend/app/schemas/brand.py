from pydantic import BaseModel, Field, ConfigDict
from typing import Optional, List
from uuid import UUID
from tortoise.contrib.pydantic import pydantic_model_creator
from app.models.Brand_Model import Brand

# Forward reference or simple schema to avoid circular imports if necessary
class BrandOwnerSchema(BaseModel):
    id: UUID
    username: str

class BrandCreate(BaseModel):
    name: str = Field(min_length=1, max_length=255)
    description: Optional[str] = None

class BrandResponse(BaseModel):
    id: int
    name: str
    logo_url: Optional[str] = None
    description: Optional[str] = None
    owners: List[BrandOwnerSchema] = []


    model_config = ConfigDict(from_attributes=True)

Brand_Pydantic = pydantic_model_creator(Brand, name="Brand")
BrandIn_Pydantic = pydantic_model_creator(Brand, name="BrandIn", include=["name", "description"])