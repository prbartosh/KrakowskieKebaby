from tortoise.models import Model
from tortoise import fields

class User(Model):
    id = fields.UUIDField(primary_key=True)
    name = fields.TextField()
    created = fields.DatetimeField(auto_now_add=True)

    def __str__(self):
        return self.name
    




