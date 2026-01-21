from tortoise import fields
from tortoise.models import Model

from app import models
# from app.models import User_Model
# from app.models import KebabPoint_Model
# from app.models import MenuItem_Model
# from app.models import Reaction_Model

class Review(Model):
    id = fields.IntField(primary_key=True)

    general_stars = fields.IntField()
    size_to_price_stars = fields.IntField(null=True)
    description = fields.CharField(max_length=516, null=True)

    author: fields.ForeignKeyRelation["models.User"] = fields.ForeignKeyField(
        "models.User",
        related_name="reviews",
        on_delete=fields.CASCADE
    )

    # TARGET (of the review):
    # TARGET: could be kebab_point
    kebab_point: fields.ForeignKeyRelation["models.KebabPoint"] = fields.ForeignKeyField(
        "models.KebabPoint",
        related_name="reviews",
        null=True,
        on_delete=fields.CASCADE
    )
    # OR menu_item
    # menu_item: fields.ForeignKeyRelation["models.MenuItem"] = fields.ForeignKeyField(
    #     "models.MenuItem",
    #     related_name="reviews",
    #     null=True,
    #     on_delete=fields.CASCADE
    # )
    # TO DO: add validation in application logic to only one from KEBABPOINT and MENUITEM

    # can have many Reactions
    reactions: fields.ReverseRelation["models.Reaction"]
    