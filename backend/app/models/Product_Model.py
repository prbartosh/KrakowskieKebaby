from tortoise.models import Model
from tortoise import fields

from app import models
from app.models import MenuItem_Model
from app.models import Brand_Model

class Product(Model):
    id = fields.IntField(primary_key=True)
    brand: fields.ForeignKeyRelation["models.Brand_Model.Brand"] = fields.ForeignKeyField(
        "models.Brand", related_name='products', on_delete=fields.CASCADE)
    name = fields.CharField(255)
    description = fields.TextField()
    base_price = fields.DecimalField(max_digits=10, decimal_places=2)
    photo_url = fields.CharField(2048)
    is_active = fields.BooleanField(default=True)
    menu_items: fields.ReverseRelation["MenuItem_Model"]
