import os
from copy import deepcopy
from dotenv import load_dotenv

from app.core.config import TORTOISE_ORM

load_dotenv()

AERICH_TORTOISE_ORM = deepcopy(TORTOISE_ORM)
# The database host, when accessed from outside the Docker container (e.g., for migrations), is 'localhost'.
AERICH_TORTOISE_ORM["connections"]["default"] = (
    f"postgres://{os.getenv('POSTGRES_USER')}:"
    f"{os.getenv('POSTGRES_PASSWORD')}@"
    f"localhost:"
    f"{os.getenv('POSTGRES_PORT')}/"
    f"{os.getenv('POSTGRES_DB')}"
)
