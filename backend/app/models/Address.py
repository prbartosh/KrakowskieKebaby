from tortoise.models import Model
from tortoise import fields

from app.models.KebabPoint import KebabPoint

class Address(Model):
    ID = fields.IntField(primary_key=True)
    latitude = fields.FloatField()
    longitude = fields.FloatField()
    city = fields.CharField(255)
    street = fields.CharField(255)
    postalCode = fields.CharField(255)

    # relation = is part of one KebabPoint = OnetoOne relation
    kebabPoint: fields.OneToOneRelation[KebabPoint] = fields.OneToOneField(
        "models.KebabPoint", 
        related_name="address"
        )
