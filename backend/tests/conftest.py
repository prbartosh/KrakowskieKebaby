import os
import pytest
from unittest import mock
from httpx import AsyncClient, ASGITransport

# We mock the configuration before importing app.main
# This ensures that when app.main is imported, it uses our test configuration
# instead of trying to connect to a real Postgres database.
from app.core import config

# Override the TORTOISE_ORM config to use SQLite in memory
config.TORTOISE_ORM = {
    "connections": {"default": "sqlite://:memory:"},
    "apps": {
        "models": {
            # Wskazujemy konkretną listę modeli, zamiast przepisywać z configu, 
            # bo w teście config może nie być jeszcze załadowany
            "models": [
                'aerich.models',
                'app.models.User_Model',
                'app.models.Address_Model',
                'app.models.Brand_Model',
                'app.models.Category_Model',
                "app.models.KebabPoint_Model",
                "app.models.KebabPointPhoto_Model",
                "app.models.Menu_Model",
                "app.models.MenuItem_Model",
                "app.models.Notification_Model",
                "app.models.Reaction_Model",
                "app.models.Review_Model",
                'app.models.Role_Model',
                "app.models.Tag_Model",
                "app.models.Product_Model",
            ],
            "default_connection": "default",
        }
    },
    "generate_schemas": True 
}

from app.main import app
from tortoise import Tortoise
from app.models.Role_Model import Role, Roles

@pytest.fixture(scope="session")
def event_loop():
    """Create an instance of the default event loop for each test case."""
    import asyncio
    try:
        loop = asyncio.get_running_loop()
    except RuntimeError:
        loop = asyncio.new_event_loop()
    yield loop
    loop.close()

@pytest.fixture(scope="module")
def anyio_backend():

    return "asyncio"

@pytest.fixture(scope="module")
async def client():

    # AsyncClient acts as a client to our app, triggering startup/shutdown events
    async with AsyncClient(transport=ASGITransport(app=app), base_url="http://test") as c:
        yield c



@pytest.fixture(scope="module", autouse=True)
async def init_db():
    # Inicjalizujemy Tortoise ręcznie przed testami, żeby mieć pewność
    await Tortoise.init(config=config.TORTOISE_ORM)
    await Tortoise.generate_schemas()
    
    # Seed roles for tests
    for role_name in Roles:
        await Role.get_or_create(role=role_name.value)

    yield
    
    await Tortoise.close_connections()



