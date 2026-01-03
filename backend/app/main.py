from contextlib import asynccontextmanager
from fastapi import FastAPI, Depends
from fastapi.security import OAuth2PasswordBearer, OAuth2PasswordRequestForm
from fastapi.staticfiles import StaticFiles




from tortoise.contrib.fastapi import register_tortoise
from typing import List
from typing_extensions import Annotated

from app.core.config import TORTOISE_ORM
from app.services.file_service import UPLOAD_ROOT

from app.models.User_Model import User, User_Pydantic, UserIn_Pydantic
from app.models.Role_Model import Role, Roles
from .api.dependencies import oauth2_scheme
from .api.endpoints import users, auth, admin, secret
from .api.endpoints import kebab_point, kebab_brand, menu_item
from .api.endpoints import products

@asynccontextmanager
async def lifespan(app: FastAPI):
     print("Seeding inital data: Roles")
     for role_name in Roles:
          role_obj, created = await Role.get_or_create(
               role=role_name.value)
          if created:
               print(f"  -  Created role: {role_name.name}")
          else:
               print(f"  - Role already exists: {role_name.name}")
     yield

app = FastAPI(title="KebabFinder API", lifespan=lifespan)
register_tortoise(
    app,
    config=TORTOISE_ORM,
    generate_schemas=True,
    add_exception_handlers=True,
)

app.mount("/static", StaticFiles(directory=UPLOAD_ROOT), name="static")

app.include_router(users.router)
app.include_router(kebab_brand.router)
app.include_router(products.router)
app.include_router(admin.router)
app.include_router(secret.router)
app.include_router(auth.router)
# app.include_router(kebab_point.router)
# app.include_router(menu_item.router)




