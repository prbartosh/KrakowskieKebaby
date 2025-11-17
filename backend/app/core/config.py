import os
from dotenv import load_dotenv
load_dotenv()

TORTOISE_ORM = {
    "connections": {
        'default': (f"postgres://{os.getenv('POSTGRES_USER')}:"
                    f"{os.getenv('POSTGRES_PASSWORD')}@"
                    f"{os.getenv('POSTGRES_HOST')}:"
                    f"{os.getenv('POSTGRES_PORT')}/"
                    f"{os.getenv('POSTGRES_DB')}"
                    )
    },
    "apps": {
        "models": {
            "models": [
                # 'tests.models',
                'aerich.models',
                'app.models.User_Model',
                'app.models.Role_Model',
                "app.models.Address",
                "app.models.Brand",
                "app.models.KebabPoint",
                # "app.models.BusinessOwner",
                # "app.models.Category",
                # "app.models.Favorite",
                # "app.models.FilterStrategy",
                # "app.models.Menu",
                # "app.models.MenuItem",
                "app.models.Notification_Model",
                # "app.models.PopularityFilter",
                # "app.models.Rating",
                # "app.models.RatingFilter",
                # "app.models.Reaction",
                # "app.models.Review",
                # "app.models.Tag",
                # "app.models.TagFilter",
            ],
            'default_connection': 'default',
        }
    },
}