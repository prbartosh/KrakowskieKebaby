import os
from dotenv import load_dotenv
load_dotenv()

TORTOISE_ORM = {
    "connections": {
        # postgresql+asyncpg://jebaniec:Kupa123$%^@db:5432/kebab
        # postgres://postgres:qwerty123@localhost:5432/events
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
                'app.models.User',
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
            'default_connection': 'default',
        }
    },
}