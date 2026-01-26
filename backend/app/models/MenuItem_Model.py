from tortoise import fields
from tortoise.models import Model

from app import models
from app.models import Review_Model, Product_Model

from tortoise.contrib.pydantic import pydantic_model_creator

class MenuItem(Model):
    id = fields.IntField(primary_key=True)
    # belongs to one category
    category = fields.ForeignKeyField("models.Category",related_name="menu_items")
    # product_id - wskazuje na Product
    product: fields.ForeignKeyRelation["models.Product_Model.Product"] = fields.ForeignKeyField(
        "models.Product", related_name="menu_items", on_delete=fields.CASCADE
    )
    price = fields.DecimalField(max_digits=10, decimal_places=2)
    is_available = fields.BooleanField(default=True)

    # Can have many Reviews
    reviews: fields.ReverseRelation["Review_Model"]

    # Has many Tags (many to many)
    tags = fields.ManyToManyField(
        "models.Tag",
        related_name="menu_items",
        through="menuitem_tags" # name of the new table
    )

    @property
    def product_name(self) -> str:
        """Get product name from the related product."""
        if hasattr(self, '_product_name_cache'):
            return self._product_name_cache
        # Try to get from prefetched product
        try:
            if self.product and hasattr(self.product, 'name'):
                return self.product.name
        except Exception:
            pass
        return ""

    def __str__(self):
        return f"MenuItem (ID: {self.id})"
    
MenuItem_Pydantic = pydantic_model_creator(MenuItem, name='MenuItem')
MenuItemIn_Pydantic = pydantic_model_creator(MenuItem, name='MenuItem_In', include=['price', 'is_available'])
