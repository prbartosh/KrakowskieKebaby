from pydantic import BaseModel, Field

class MenuCreate(BaseModel):
    name: str = Field(min_length=1, max_length=255)