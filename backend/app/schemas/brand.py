from pydantic import BaseModel, Field, ConfigDict
from typing import Optional
from uuid import UUID

class BrandCreate(BaseModel):
    name: str = Field(min_length=1, max_length=255)
    logo_url: Optional[str] = None
    description: Optional[str] = None

class BrandResponse(BaseModel):
    id: int
    name: str
    logo_url: Optional[str] = None
    description: Optional[str] = None
    owner_id:  UUID


    model_config = ConfigDict(from_attributes=True)