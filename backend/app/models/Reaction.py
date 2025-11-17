from tortoise import fields
from tortoise.models import Model
from enum import IntEnum, auto

from app import models

class ReactionType(IntEnum):
    LIKE = auto()
    HAHA = auto()
    HELPFUL = auto()

class Reaction(Model):
    id = fields.IntField(primary_key=True)
    reaction_type = fields.IntEnumField(ReactionType)

    user: fields.ForeignKeyRelation["models.User"] = fields.ForeignKeyField(
        "models.User",
        related_name="reactions",
        on_delete=fields.CASCADE
    )

    review: fields.ForeignKeyRelation["models.Review"] = fields.ForeignKeyField(
        "models.Review",
        related_name="reactions",
        on_delete=fields.CASCADE
    )