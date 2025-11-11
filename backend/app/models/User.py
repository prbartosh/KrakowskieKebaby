from tortoise.models import Model
from tortoise import fields
from app.models.Role import Role

class User(Model):
    id = fields.UUIDField(primary_key=True)
    username = fields.CharField(255)
    email = fields.CharField(255)
    profilePictureURL = fields.CharField(2048)
    honorPoints = fields.IntField()
    rank = fields.CharField(255)
    hashedPasswd = fields.CharField(2048)
    created = fields.DatetimeField(auto_now_add=True)
    
    # has on Role
    role: fields.ForeignKeyRelation[Role] = fields.ForeignKeyField(
        "models.Role", related_name="users", on_delete=fields.SET_NULL, null=True)


    def __str__(self):
        return self.username
    




