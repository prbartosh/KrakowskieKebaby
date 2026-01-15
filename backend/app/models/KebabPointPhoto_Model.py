from tortoise.models import Model
from tortoise import fields

class KebabPointPhoto(Model):
    id = fields.IntField(primary_key=True)
    url = fields.CharField(2048)
    created_at = fields.DatetimeField(auto_now_add=True)
    
    # Relacja do KebabPoint
    kebab_point: fields.ForeignKeyRelation['models.KebabPoint'] = fields.ForeignKeyField(
        "models.KebabPoint", 
        related_name="photos",
        on_delete=fields.CASCADE # Jak usuniesz kebaba, zdjęcia też znikną
    )

    def __str__(self):
        return self.url
