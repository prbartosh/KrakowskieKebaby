# NIE WIEM CO ROBIEEEE

TORTOISE_ORM = {
    "connections": {"default": "postgresql://postgres:postgres@db:5432/kebab"},
    "apps": {
        "models": ["tests.models", "aerich.models"],
        "default_connection": "default",
    }
}