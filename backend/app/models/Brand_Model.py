from tortoise.models import Model
from tortoise import fields

from app import models
from app.models import KebabPoint_Model

class Brand(Model):
    id = fields.IntField(primary_key=True)
    name = fields.CharField(255, unique=True)
    logo_url = fields.CharField(2048, null=True)
    description = fields.TextField(null=True)
    products: fields.ReverseRelation["models.Product_Model"]

    kebab_points: fields.ReverseRelation["models.KebabPoint_Model"]

    # relations - has one or more KebabPoints = OnetoMany

    def __str__(self):
        return self.name

    def getTemplateMenu(self)->None:
        # TO DO
        return