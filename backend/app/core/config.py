import os

TORTOISE_ORM = {
    "connections": {
        'default': {
            'engine': 'tortoise.backends.asyncpg',
            'credentials': {
                'host': os.environ.get('POSTGRES_HOST'),
                'port': '5432',
                'user': os.environ.get('POSTGRES_USER'),
                'password': os.environ.get('POSTGRES_PASSWORD'),
                'database': os.environ.get('POSTGRES_DB')
            }
        }
    },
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
            'default_connection': 'default',
        }
    },
}