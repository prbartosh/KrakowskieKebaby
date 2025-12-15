from tortoise.models import Model
from tortoise import fields

from app import models
# from app.models import KebabPoint_Model

class Address(Model):
    id = fields.IntField(primary_key=True)
    latitude = fields.FloatField(null=True)
    longitude = fields.FloatField(null=True)
    city = fields.CharField(255)
    street = fields.CharField(255)
    postal_code = fields.CharField(255)

    # relation = is part of one KebabPoint = OnetoOne relation
    kebab_point: fields.OneToOneRelation['models.KebabPoint_Model.KebabPoint'] = fields.OneToOneField(
        "models.KebabPoint", 
        related_name="address"
        )
