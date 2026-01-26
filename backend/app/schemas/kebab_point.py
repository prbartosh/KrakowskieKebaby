from pydantic import BaseModel, ConfigDict
from typing import Optional, Dict, List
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