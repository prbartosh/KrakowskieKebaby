from tortoise.models import Model
from tortoise import fields

from app import models
from app.models.Brand import Brand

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
    brand: fields.ForeignKeyRelation[Brand] = fields.ForeignKeyField(
        "models.Brand",
        related_name="kebab_points"
    )
    # has one Address (composition)
    address: fields.ReverseRelation["models.Address"]
    # has one Menu (composition)
    menu: fields.ReverseRelation["models.Menu"]
    # can have many Reviews
    reviews: fields.ReverseRelation["models.Review"]
    # can be favorited by many Users (many-to-many)

    def __str__(self):
        return self.name