from tortoise import fields
from tortoise.models import Model

# from app import models
# from app.models import User_Model
# from app.models import KebabPoint_Model
# from app.models import MenuItem_Model
from app.models import Reaction_Model

class Review(Model):
    id = fields.IntField(primary_key=True)
    comment = fields.TextField(null=True)
    photo_url = fields.CharField(2048, null=True)
    created_at = fields.DatetimeField(auto_now_add=True)

    general_stars = fields.IntField()
    size_to_price_stars = fields.IntField()

    author: fields.ForeignKeyRelation["User_Model.User"] = fields.ForeignKeyField(
        "models.User",
        related_name="reviews",
        on_delete=fields.CASCADE
    )
    # TARGET: could be kebab_point
    kebab_point: fields.ForeignKeyRelation["KebabPoint_Model.KebabPoint"] = fields.ForeignKeyField(
        "models.KebabPoint",
        related_name="reviews",
        null=True,
        on_delete=fields.CASCADE
    )
    # OR menu_item
    menu_item: fields.ForeignKeyRelation["MenuItem_Model.MenuItem"] = fields.ForeignKeyField(
        "models.MenuItem",
        related_name="reviews",
        null=True,
        on_delete=fields.CASCADE
    )
    # TO DO: add validation in application logic to only one from KEBABPOINT and MENUITEM

    # can have many Reactions
    reactions: fields.ReverseRelation["Reaction_Model"]
    