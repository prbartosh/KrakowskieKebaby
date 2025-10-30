from tortoise.models import Model
from tortoise import fields

class Tournament(Model):
    id = fields.IntField(primary_key=True)
    name = fields.CharField(max_length=20)

class Event(Model):
    id = fields.IntField(primary_key=True)
    name = fields.CharField(max_length=20)
    tournament = fields.ForeignKeyField('models.Tournament', related_name='events')
    participants = fields.ManyToManyField('models.Team', related_name='events', through='event_team')

class Team(Model):
    id = fields.IntField(primary_key=True)
    name = fields.CharField(max_length=20)