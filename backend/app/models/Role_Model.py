from enum import IntEnum, auto
from tortoise.models import Model
from tortoise import fields
from app import models

class Roles(IntEnum):
    USER = auto()
    ADMIN = auto()
    OWNER = auto()

class Role(Model):
    id = fields.IntField(primary_key=True)
    role = fields.IntEnumField(Roles)
    
    users: fields.ReverseRelation["models.User_Model"]

    class Meta:
        table = "role"

    def __str__(self):
        return Roles(self.role).name