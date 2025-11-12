from tortoise.models import Model
from tortoise import fields

from app import models
from app.models.Brand import Brand

class KebabPoint(Model):
    ID = fields.IntField(primary_key=True)
    # nazwa default = nazwa branda z możliwością edycji np. 'Diamond "przy wiśle"'
    name = fields.CharField(255)
    openingHours = fields.JSONField()
    phoneNumber = fields.CharField(
        max_length=20,
        null=True,
        default=None
    )

    # relations
    # belongs to one Brand
    brand: fields.ForeignKeyRelation[Brand] = fields.ForeignKeyField(
        "models.Brand",
        related_name="kebabPoints"
    )
    # has one Address (composition)
    address: fields.ReverseRelation["models.Address"]
    # has one Menu (composition)
    # can have many Reviews
    # can be favorited by many Users (many-to-many)

    def __str__(self):
        return self.name