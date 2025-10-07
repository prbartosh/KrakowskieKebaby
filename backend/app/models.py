from tortoise import fields, models

class Kebab(models.Model):
    id = fields.IntField(pk=True)
    name = fields.CharField(max_length=100)
    rating = fields.FloatField()
    location = fields.CharField(max_length=200, null=True)
