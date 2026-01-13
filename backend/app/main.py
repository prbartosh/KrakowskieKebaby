from contextlib import asynccontextmanager
from app.services import user_service
from fastapi import FastAPI, Depends
from fastapi.security import OAuth2PasswordBearer, OAuth2PasswordRequestForm
from fastapi.staticfiles import StaticFiles




from tortoise.contrib.fastapi import register_tortoise
from typing import List
from typing_extensions import Annotated

from app.core.config import TORTOISE_ORM
from app.services.file_service import UPLOAD_ROOT
from fastapi.middleware.cors import CORSMiddleware

from app.models.User_Model import User, User_Pydantic, UserIn_Pydantic
from app.models.Role_Model import Role, Roles
from .api.dependencies import oauth2_scheme
from .api.endpoints import admin_api, brand_api, kebab_point_api, users, auth, secret, menu_item
from .api.endpoints import products


# ręcznie pisane przez pajora :)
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
     

     async def create_user(key: str):
          key_data = UserIn_Pydantic(
               username=f"{key}",
               email=f'{key}@gmail.com',
               hashed_password=f'Strong{key}123'
          )
          try:
               created_key = await users.create_user(key_data)
               print(f"  - User created: {created_key.username}")
               print(f"  - with ID: {created_key.id}")
               # print(f'  - with role: {await created_key.role}')
               return created_key
          except Exception as e:
               print(f"exception: {e}")
               created_key = await User.get_or_none(username=key)
               if created_key:
                    print(f'  - User already exists: "{created_key.username}"')
                    print(f'  - with ID: {created_key.id}')
                    print(f'  - with role: {await created_key.role}')
               else:
                    print(f"500 INTERNAL ERROR - no {key} user in db!")
          return created_key
     
     # create admin function
     async def create_admin(key: str):
          key_data = UserIn_Pydantic(
               username=f"{key}",
               email=f'{key}@gmail.com',
               hashed_password=f'Strong{key}123'
          )
          try:
               created_key = await secret.create_admin_user(key_data, "4b128a00cf42bc61c74a9013ecfa081e8d5e692e706db89b9af61dad39a8f3e1")
               print(f"  - User created: {created_key.username}")
               print(f"  - with ID: {created_key.id}")
               # print(f'  - with role: {await created_key.role}')
               return created_key
          except Exception as e:
               print(f"exception: {e}")
               created_key = await User.get_or_none(username=key)
               if created_key:
                    print(f'  - User already exists: "{created_key.username}"')
                    print(f'  - with ID: {created_key.id}')
                    print(f'  - with role: {await created_key.role}')
               else:
                    print(f"500 INTERNAL ERROR - no {key} user in db!")
          return created_key
     
     # create user
     print("Seeding initial data: Users")
     # users = []
     user1 = await create_user("user")
     # users.append(user1)
     # create owner-user
     # owners = []
     owner1 = await create_user("owner1")
     owner2 = await create_user("owner2")
     # owners.append(owner1)
     # owners.append(owner2)
     # create admin
     # admins = []
     admin = await create_admin("admin")
     # admins.append(admin)

     # grand owner privilige to owner user
     msg0 = await admin_api.grant_owner_privileges(owner1.id)
     print(msg0)
     msg1 = await admin_api.grant_owner_privileges(owner2.id)
     print(msg1)

     yield

app = FastAPI(title="KebabFinder API", lifespan=lifespan)

app.add_middleware(
     CORSMiddleware,
     allow_origins=["*"],
     allow_credentials=True,
     allow_methods=["*"],
     allow_headers=["*"],
)
register_tortoise(
    app,
    config=TORTOISE_ORM,
    generate_schemas=True,
    add_exception_handlers=True,
)

app.mount("/static", StaticFiles(directory=UPLOAD_ROOT), name="static")

app.include_router(users.router)
app.include_router(brand_api.router)
app.include_router(kebab_point_api.router)
app.include_router(products.router)
app.include_router(admin_api.router)
app.include_router(secret.router)
app.include_router(auth.router)
# app.include_router(menu_item.router)




