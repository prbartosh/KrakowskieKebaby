from tortoise.models import Model
from tortoise import fields
from app.models.Role import Role

class User(Model):
    id = fields.UUIDField(primary_key=True)
    username = fields.TextField()
    email = fields.TextField()
    profilePictureURL = fields.TextField()
    honorPoints = fields.IntField()
    rank = fields.TextField()
    hashedPasswd = fields.TextField()
    created = fields.DatetimeField(auto_now_add=True)
    
    # has on Role
    role: fields.ForeignKeyRelation[Role] = fields.ForeignKeyField(
        "models.Role", related_name="users")


    def __str__(self):
        return self.username
    




