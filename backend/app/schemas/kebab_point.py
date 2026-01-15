from pydantic import BaseModel, ConfigDict
from typing import Optional, Dict, List
from app.schemas.address_schema import AddressCreate, AddressResponse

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
    # Photos are uploaded separately

class KebabPointResponse(BaseModel):
    id: int
    name: str
    opening_hours: Optional[Dict[str, str]] = None
    phone_number: Optional[str] = None
    brand_id: int
    address: Optional[AddressResponse] = None
    photos: List[KebabPointPhotoResponse] = []

    model_config = ConfigDict(from_attributes=True)




