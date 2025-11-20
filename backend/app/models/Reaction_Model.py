from tortoise import fields
from tortoise.models import Model
from enum import IntEnum, auto

from app import models
from app.models import User_Model
from app.models import Review_Model

class ReactionType(IntEnum):
    LIKE = auto()
    HAHA = auto()
    HELPFUL = auto()

class Reaction(Model):
    id = fields.IntField(primary_key=True)
    reaction_type = fields.IntEnumField(ReactionType)

    user: fields.ForeignKeyRelation["User_Model.User"] = fields.ForeignKeyField(
        "models.User",
        related_name="reactions",
        on_delete=fields.CASCADE
    )

    review: fields.ForeignKeyRelation["Review_Model.Review"] = fields.ForeignKeyField(
        "models.Review",
        related_name="reactions",
        on_delete=fields.CASCADE
    )