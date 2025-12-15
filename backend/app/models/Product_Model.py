from tortoise.models import Model
from tortoise import fields

from app import models

class Product(Model):
    id = fields.IntField(primary_key=True)
    brand_id: fields.ForeignKeyRelation["models.Brand_Model.Brand"] = fields.ForeignKeyField(
        "models.Brand", related_name='products', on_delete=fields.SET_NULL, null=False)
    name = fields.CharField(255)
    description = fields.TextField()
    base_price = fields.DecimalField
    photo_url = fields.CharField(2048)
    is_active = fields.BooleanField