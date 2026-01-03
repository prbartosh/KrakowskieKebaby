from pydantic import BaseModel
from typing import Optional

class AddressCreate(BaseModel):
    city: str
    street: str
    postal_code: str
    latitude: Optional[float] = None
    longitude: Optional[float] = None



    