from tortoise import fields
from tortoise.models import Model

from app import models
from app.models import MenuItem_Model
# from app.models import Menu_Model

class Category(Model):
    id = fields.IntField(primary_key=True)
    name = fields.CharField(255)

    #belongs to one menu
    menu = fields.ForeignKeyField(
        "models.Menu",
        related_name="categories"
    )

    # relations - contains many MenuItems
    menu_items: fields.ReverseRelation["models.MenuItem_Model"]

    def __str__(self):
        return self.name