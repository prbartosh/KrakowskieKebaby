from tortoise.models import Model
from tortoise import fields
from tortoise.contrib.pydantic import pydantic_model_creator
from app import models

class Product(Model):
    id = fields.IntField(primary_key=True)
    name = fields.CharField(255)
    description = fields.TextField()
    base_price = fields.DecimalField(max_digits=10, decimal_places=2)
    photo_url = fields.CharField(2048, null=True)
    is_active = fields.BooleanField(default=True)
    brand: fields.ForeignKeyRelation["models.Brand"] = fields.ForeignKeyField(
        "models.Brand", related_name='products', on_delete=fields.CASCADE)

    menu_items: fields.ReverseRelation["models.MenuItem"]

# Product_Pydantic = pydantic_model_creator(Product, name="Product")