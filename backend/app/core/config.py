from dotenv import load_dotenv
import os

load_dotenv()

TORTOISE_ORM = {
    "connections": {
        "default": os.environ.get("DATABASE_URL")},
    "apps": {
        "models": {
            "models": [
                "app.models.User",
                # "app.models.Address",
                # "app.models.Brand",
                # "app.models.BusinessOwner",
                # "app.models.Category",
                # "app.models.Favorite",
                # "app.models.FilterStrategy",
                # "app.models.KebabPoint",
                # "app.models.Menu",
                # "app.models.MenuItem",
                # "app.models.Notification",
                # "app.models.PopularityFilter",
                # "app.models.Rating",
                # "app.models.RatingFilter",
                # "app.models.Reaction",
                # "app.models.Review",
                # "app.models.Role",
                # "app.models.Tag",
                # "app.models.TagFilter",
            ],
            "default_connection": "default",
        }
    },
}