from tortoise.models import Model
from tortoise import fields

from app import models
# from app.models import Brand_Model
# from app.models import Address_Model
# from app.models import Menu_Model
# from app.models import Review_Model
# from app.models import User_Model

class KebabPoint(Model):
    id = fields.IntField(primary_key=True)
    # nazwa default = nazwa branda z możliwością edycji np. 'Diamond "przy wiśle"'
    name = fields.CharField(255)
    opening_hours = fields.JSONField(null=True)
    phone_number = fields.CharField(
        max_length=20,
        null=True,
        default=None
    )
    
    # relations
    # belongs to one Brand
    brand: fields.ForeignKeyRelation['models.Brand'] = fields.ForeignKeyField(
        "models.Brand",
        related_name="kebab_points"
    )
    # has one Address (composition)
    address: fields.OneToOneRelation["models.Address"] = fields.OneToOneField(
        "models.Address",
        related_name="kebab_point"
    )
    # has one Menu (aggregation/shared)
    menu: fields.ForeignKeyRelation["models.Menu"] = fields.ForeignKeyField(
        "models.Menu",
        related_name="kebab_points",
        on_delete=fields.SET_NULL,
        null=True
    )
    # can have many Reviews
    reviews: fields.ReverseRelation["models.Review"]
    # can be favorited by many Users (many-to-many)
    favorited_by: fields.ManyToManyRelation["models.User"]

    # has many Photos
    photos: fields.ReverseRelation["models.KebabPointPhoto"]

    # Rating Caching
    average_rating = fields.DecimalField(max_digits=3, decimal_places=2, default=0.00)
    review_count = fields.IntField(default=0)

    @property
    def tags(self) -> list[str]:
        tags_set = set()
        try:
            if self.menu:
                # Iterate directly; prefetched relations are iterable
                for category in self.menu.categories:
                    for item in category.menu_items:
                        for tag in item.tags:
                            tags_set.add(tag.name)
        except Exception as e:
            # print(f"Error calculating tags for KebabPoint {self.id}: {e}")
            pass
        return list(tags_set)

    def __str__(self):
        return self.name