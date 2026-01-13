from tortoise.models import Model
from tortoise import fields

from app import models
# from app.models import KebabPoint_Model
# from app.models import Category_Model

class Menu(Model):
    id = fields.IntField(primary_key=True)
    name = fields.CharField(max_length=255)
    # belongs to one brand
    brand: fields.ForeignKeyRelation["models.Brand"] = fields.ForeignKeyField(
        "models.Brand", related_name="menu")
    

    # relations - can be used by many KebabPoints
    kebab_points: fields.ReverseRelation["models.KebabPoint"]


    # relations - contains many Categorys
    categories: fields.ReverseRelation["models.Category"]
    
    def __str__(self):
        return f"Menu (ID: {self.id})"