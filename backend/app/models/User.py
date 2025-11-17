from tortoise.models import Model
from tortoise import fields
from app import models

class User(Model):
    id = fields.UUIDField(primary_key=True)
    username = fields.CharField(255, unique=True)
    email = fields.CharField(255, unique=True)
    profile_picture_url = fields.CharField(2048, null=True)
    honor_points = fields.IntField(default=0)
    rank = fields.CharField(255)
    hashed_passwd = fields.CharField(2048, null=False)
    created = fields.DatetimeField(auto_now_add=True)
    
    # has on Role
    role: fields.ForeignKeyRelation["models.Role"] = fields.ForeignKeyField(
        "models.Role", related_name="users", on_delete=fields.SET_NULL, null=True)

    # can have many reviews
    reviews: fields.ReverseRelation["models.Review"]

    # can react to others review
    reactions: fields.ReverseRelation["models.Reaction"]

    # can receive many notification
    notification: fields.ReverseRelation["models.Notification"]

    def __str__(self):
        return self.username
    




