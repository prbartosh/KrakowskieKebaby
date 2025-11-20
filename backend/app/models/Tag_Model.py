from tortoise import fields
from tortoise.models import Model

from app import models
from app.models import MenuItem_Model

class Tag(Model):
    id = fields.IntField(primary_key=True)
    name = fields.CharField(255, unique=True)

    # can be on many MenuItems(many-to-many)
    menu_items: fields.ManyToManyRelation["models.MenuItem_Model"]

    def __str__(self):
        return self.name