import os
from dotenv import load_dotenv
load_dotenv()

SENTRY_DSN = os.getenv("SENTRY_DSN")
ENVIRONMENT = os.getenv("ENVIRONMENT", "development")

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
                'app.models.Address_Model',
                'app.models.Brand_Model',
                'app.models.Category_Model',
                # "app.models.FilterStrategy_Model",
                "app.models.KebabPoint_Model",
                "app.models.KebabPointPhoto_Model",
                "app.models.Menu_Model",
                "app.models.MenuItem_Model",
                "app.models.Notification_Model",
                # "app.models.PopularityFilter_Model",
                # "app.models.Rating_Model",
                # "app.models.RatingFilter_Model",
                "app.models.Reaction_Model",
                "app.models.Review_Model",
                'app.models.Role_Model',
                "app.models.Tag_Model",
                # "app.models.TagFilter_Model",
                
                "app.models.Product_Model",
            ],
            'default_connection': 'default',
        }
    },
    "generate_schemas": True
}