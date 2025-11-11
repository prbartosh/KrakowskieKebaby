from enum import IntEnum, auto
from tortoise.models import Model
from tortoise import fields
from app import models

class Roles(IntEnum):
    UnloggedUser = auto()
    LoggedUser = auto()
    BusinessOwner = auto()
    Admin = auto()

class Role(Model):
    id = fields.IntField(primary_key=True)
    role = fields.IntEnumField(Roles)
    
    users: fields.ReverseRelation["models.User"]

    class Meta:
        table = "role"

    def __str__(self):
        return self.role