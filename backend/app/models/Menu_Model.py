from tortoise.models import Model
from tortoise import fields

from app import models
# from app.models import KebabPoint_Model
# from app.models import Category_Model

class Menu(Model):
    id = fields.IntField(primary_key=True)

    # relations - is part to one KebabPoint OneToOne
    kebab_point: fields.OneToOneRelation["models.KebabPoint_Model.KebabPoint"] = fields.OneToOneField(
        "models.KebabPoint",
        related_name= "menu"
    )

    # relations - contains many Categorys
    categories: fields.ReverseRelation["models.Category_Model"]
    
    def __str__(self):
        return f"Menu (ID: {self.id})"