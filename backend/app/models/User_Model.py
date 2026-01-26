from enum import StrEnum, auto
from tortoise.models import Model
from tortoise import fields

from app import models
# from app.models import Role_Model
# from app.models import Review_Model
# from app.models import Reaction_Model
# from app.models import Notification_Model
# from app.models import Brand_Model

from tortoise.contrib.pydantic import pydantic_model_creator

# TODO: ustalić klasy
#  zmienić enum na int enum i później inkrementować wartość żeby zmienić range i jej nazwę
class Ranks(StrEnum):
    FIRST = 'Nowicjusz Kebabu'
    SECOND = 'Kebabowy Smakosz'
    THIRD = 'Ostry Gracz'
    FOURTH = 'Mistrz kebabu'
    FIFTH = 'Miesiany-Miesiany enjoyer'

class User(Model):
    id = fields.UUIDField(primary_key=True)
    username = fields.CharField(255, unique=True)
    hashed_password = fields.CharField(2048)
    email = fields.CharField(255, unique=True)
    
    avatar_URL = fields.CharField(2048, null=True)
    honor_points = fields.IntField(null=True, default=0)
    rank = fields.CharEnumField(Ranks, null=True, default=Ranks.FIRST)
    created = fields.DatetimeField(auto_now_add=True)
    
    # has on Role
    role: fields.ForeignKeyRelation["models.Role"] = fields.ForeignKeyField(
        "models.Role", related_name="users", on_delete=fields.SET_NULL, null=True)


    # can react to others review
    reactions: fields.ReverseRelation["models.Reaction"]

    # can receive many notification
    notification: fields.ReverseRelation["models.Notification"]

    # can have many brands (many to many)
    brands: fields.ManyToManyRelation["models.Brand"]


    # can add many favourite kebabpoints ManyToMany
    favourites = fields.ManyToManyField(
        "models.KebabPoint",
        related_name="favorites_by",
        through="favourite"
    )

    # can have many reviews
    reviews: fields.ReverseRelation['models.Review']

    def __str__(self):
        return self.username
    

User_Pydantic = pydantic_model_creator(User, name='User')
UserIn_Pydantic = pydantic_model_creator(User, name='UserIn', include=["username", "hashed_password", "email"])
UserPublic_Pydantic = pydantic_model_creator(User, name='UserPublic', include=["username", "avatar_URL", "honor_points", "rank", "created", "role", "favourites"])

