from tortoise.models import Model
from tortoise import fields

from app import models
# from app.models import KebabPoint_Model
# from app.models import Product_Model


class Brand(Model):
    id = fields.IntField(primary_key=True)
    name = fields.CharField(255, unique=True)
    logo_url = fields.CharField(2048, null=True)
    description = fields.TextField(null=True)
    products: fields.ReverseRelation["models.Product"]

    # one brand can have many owners and owners can have many brands
    owners = fields.ManyToManyField(
        "models.User",
        related_name="brands",
        through="brands_owners",
    )

    # can have many kebab points
    kebab_points: fields.ReverseRelation["models.KebabPoint"]
    #  can have many menu
    menu: fields.ReverseRelation["models.Menu"]
    

    # relations - has one or more KebabPoints = OnetoMany

    def __str__(self):
        return self.name

    def getTemplateMenu(self)->None:
        # TO DO
        return