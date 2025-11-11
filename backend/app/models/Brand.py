from tortoise.models import Model
from tortoise import fields

from app import models

class Brand(Model):
    ID = fields.IntField(primary_key=True)
    name = fields.CharField(255)
    logoURL = fields.CharField(2048)
    description = fields.TextField()

    kebabPoints: fields.ReverseRelation["models.KebabPoint"]

    # relations - has one or more KebabPoints = OnetoMany

    def getTemplateMenu()->None:
        return