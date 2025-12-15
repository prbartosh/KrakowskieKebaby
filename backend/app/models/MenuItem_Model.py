from tortoise import fields
from tortoise.models import Model

from app import models
from app.models import Review_Model

from tortoise.contrib.pydantic import pydantic_model_creator

class MenuItem(Model):
    id = fields.IntField(primary_key=True)
    name = fields.CharField(255)
    description = fields.TextField(null=True)
    price = fields.DecimalField(max_digits=10, decimal_places=2)
    photo_url = fields.CharField(2048, null=True)

    # belongs to one Category
    category = fields.ForeignKeyField(
        "models.Category",
        related_name="menu_items"
    )

    # Can have many Reviews
    reviews: fields.ReverseRelation["models.Review_Model"]

    # Has many Tags (many to many)
    tags = fields.ManyToManyField(
        "models.Tag",
        related_name="menu_items",
        through="menuitem_tags" # name of the new table
    )

    def __str__(self):
        return self.name
    
MenuItem_Pydantic = pydantic_model_creator(MenuItem, name='MenuItem')
MenuItemIn_Pydantic = pydantic_model_creator(MenuItem, name='MenuItem', include=['name', 'description', 'price', 'photo_url', 'category'])
