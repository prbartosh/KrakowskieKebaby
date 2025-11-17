from tortoise.models import Model
from tortoise import fields
from app.models.Role import Role

from tortoise.contrib.pydantic import pydantic_model_creator


class User(Model):
    id = fields.UUIDField(primary_key=True)
    username = fields.CharField(255)
    hashed_password = fields.CharField(2048)
    
    email = fields.CharField(255)
    profile_picture_URL = fields.CharField(2048)
    honor_points = fields.IntField()
    rank = fields.CharField(255)
    created = fields.DatetimeField(auto_now_add=True)
    
    # has on Role
    role: fields.ForeignKeyRelation[Role] = fields.ForeignKeyField(
        "models.Role", related_name="users", on_delete=fields.SET_NULL, null=True)


    def __str__(self):
        return self.username
    

User_Pydantic = pydantic_model_creator(User, name='User')
UserIn_Pydantic = pydantic_model_creator(User, name='UserIn', include=['username', 'hashed_password'])


