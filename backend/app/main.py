from fastapi import FastAPI, Depends
from fastapi.security import OAuth2PasswordBearer, OAuth2PasswordRequestForm



from tortoise.contrib.fastapi import register_tortoise
from typing import List
from typing_extensions import Annotated

from app.core.config import TORTOISE_ORM

from app.models.User_Model import User, User_Pydantic, UserIn_Pydantic
from app.models.Role_Model import Role, Roles
from .api.endpoints import users, auth, admin, secret
from .api.dependencies import oauth2_scheme
# from .api.endpoints import kebab_points

app = FastAPI(title="KebabFinder API")
register_tortoise(
    app,
    config=TORTOISE_ORM,
    generate_schemas=True,
    add_exception_handlers=True,
)

app.include_router(users.router)
app.include_router(auth.router)
app.include_router(admin.router)
app.include_router(secret.router)
# app.include_router(kebab_points.router)

@app.on_event("startup")
async def seed_roles():
     print("Seeding inital data: Roles")
     for role_name in Roles:
          role_obj, created = await Role.get_or_create(
               role=role_name.value)
          if created:
               print(f"  -  Created role: {role_name.name}")
          else:
               print(f"  - Role already exists: {role_name.name}")

@app.get('/kebab_points/closest')
async def get_closes_kebab_points(token: Annotated[str, Depends(oauth2_scheme)]):
     return {"closest kebabs": {
          "1": "Alibaba",
          "2": "Diamond",
          "3": "freedom",
          "4": "Khsamis"},
        }


