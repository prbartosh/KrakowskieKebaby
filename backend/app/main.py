from fastapi import FastAPI
from tortoise.contrib.fastapi import register_tortoise
from tortoise.contrib.pydantic import pydantic_model_creator
from typing import List

from app.core.config import TORTOISE_ORM
# from app.models.User import User
# from app.models.Role import Role

app = FastAPI(title="KebabFinder API")

register_tortoise(
    app,
    config=TORTOISE_ORM,
    generate_schemas=True,
    add_exception_handlers=True,
)

# --- New Code ---
# Create Pydantic models from your Tortoise model for API validation and response.
# User_Pydantic will be used for responses (includes all fields).
# User_Pydantic = pydantic_model_creator(User, name="User")
# UserIn_Pydantic will be used for creation (excludes read-only fields like id, created).
# UserIn_Pydantic = pydantic_model_creator(User, name="UserIn", exclude_readonly=True)


# @app.post("/users", response_model=User_Pydantic)
# async def create_user(user: UserIn_Pydantic):
#     """
#     Creates a new user in the database.
#     """
#     user_obj = await User.create(**user.dict(exclude_unset=True))
#     return await User_Pydantic.from_tortoise_orm(user_obj)


# @app.get("/users", response_model=List[User_Pydantic])
# async def get_users():
#     """
#     Retrieves all users from the database.
#     """
#     return await User_Pydantic.from_queryset(User.all())
# # --- End of New Code ---


@app.get("/")
def root():
    return {"key": "value"}

