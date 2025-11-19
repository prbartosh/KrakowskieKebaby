from tortoise import fields
from tortoise.models import Model

from app import models
from app.models import Role_Model

class Notification(Model):
    id = fields.IntField(primary_key=True)
    message = fields.TextField()
    timestamp = fields.DatetimeField(auto_now_add=True)
    is_read = fields.BooleanField(default=False)

    user: fields.ForeignKeyRelation["Role_Model.User"] = fields.ForeignKeyField(
        "models.User",
        related_name="notifications",
        on_delete=fields.CASCADE
    )
