from pydantic import BaseModel, ConfigDict, field_validator
from typing import Optional, Dict, List
from decimal import Decimal
from app.schemas.address_schema import AddressCreate, AddressResponse
from app.schemas.menu_schema import MenuResponse

class KebabPointPhotoResponse(BaseModel):
    id: int
    url: str
    
    model_config = ConfigDict(from_attributes=True)

class KebabPointCreate(BaseModel):
    name: str
    brand_id: int
    address: AddressCreate
    opening_hours: Optional[Dict[str, str]] = None
    phone_number: Optional[str] = None
    menu_id: Optional[int] = None
    tags: Optional[List[str]] = None

class KebabPointUpdate(BaseModel):
    name: Optional[str] = None
    address: Optional[AddressCreate] = None
    opening_hours: Optional[Dict[str, str]] = None
    phone_number: Optional[str] = None
    menu_id: Optional[int] = None
    tags: Optional[List[str]] = None

class KebabPointResponse(BaseModel):
    id: int
    name: str
    opening_hours: Optional[Dict[str, str]] = None
    phone_number: Optional[str] = None
    brand_id: int
    address: Optional[AddressResponse] = None
    photos: List[KebabPointPhotoResponse] = []
    tags: Optional[List[str]] = None
    menu_id: Optional[int] = None
    menu: Optional[MenuResponse] = None
    
    average_rating: float = 0.0
    review_count: int = 0

    model_config = ConfigDict(from_attributes=True)

    @field_validator('average_rating', mode='before')
    @classmethod
    def validate_rating(cls, value):
        if isinstance(value, Decimal):
            return float(value)
        # In case the relation is already loaded and we can compute it
        if hasattr(value, 'reviews') and value.reviews:
            return sum(r.general_stars for r in value.reviews) / len(value.reviews)
        return value

    @field_validator('review_count', mode='before')
    @classmethod
    def validate_review_count(cls, value):
        # If the value is an integer, it's likely already the cached count.
        if isinstance(value, int):
            return value
        # If 'value' is the model instance (from_attributes=True)
        if hasattr(value, 'reviews') and value.reviews:
            return len(value.reviews)
        return 0