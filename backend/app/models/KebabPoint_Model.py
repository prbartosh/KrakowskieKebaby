from tortoise.models import Model
from tortoise import fields

from app import models
from app.models import Brand_Model
from app.models import Address_Model
from app.models import Menu_Model
from app.models import Review_Model
from app.models import User_Model

class KebabPoint(Model):
    id = fields.IntField(primary_key=True)
    # nazwa default = nazwa branda z możliwością edycji np. 'Diamond "przy wiśle"'
    name = fields.CharField(255)
    opening_hours = fields.JSONField(null=True)
    phone_number = fields.CharField(
        max_length=20,
        null=True,
        default=None
    )

    # relations
    # belongs to one Brand
    brand: fields.ForeignKeyRelation['Brand_Model.Brand'] = fields.ForeignKeyField(
        "models.Brand",
        related_name="kebab_points"
    )
    # has one Address (composition)
    address: fields.ReverseRelation["models.Address_Model"]
    # has one Menu (aggregation/shared)
    menu: fields.ForeignKeyRelation["models.Menu_Model.Menu"] = fields.ForeignKeyField(
        "models.Menu",
        related_name="kebab_points",
        on_delete=fields.SET_NULL,
        null=True
    )
    # can have many Reviews
    reviews: fields.ReverseRelation["models.Review_Model"]
    # can be favorited by many Users (many-to-many)
    favorited_by: fields.ManyToManyRelation["models.User_Model"]

    def __str__(self):
        return self.name