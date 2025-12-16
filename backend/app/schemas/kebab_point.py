from pydantic import BaseModel, ConfigDict
from typing import Optional, Dict
from app.schemas.address_schema import AddressCreate

class KebabPointCreate(BaseModel):
    name: str
    brand_id: int
    address: AddressCreate
    opening_hours: Optional[Dict[str, str]] = None
    phone_number: Optional[str] = None

class KebabPointResponse(BaseModel):
    id: int
    name: str
    opening_hours: Optional[Dict[str, str]] = None
    phone_number: Optional[str] = None
    brand_id: int

    model_config = ConfigDict(from_attributes=True)




