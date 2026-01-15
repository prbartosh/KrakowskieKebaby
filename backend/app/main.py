from contextlib import asynccontextmanager
from app.services import user_service
from fastapi import FastAPI, Depends
from fastapi.security import OAuth2PasswordBearer, OAuth2PasswordRequestForm
from fastapi.staticfiles import StaticFiles
import json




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
from .api.endpoints import products, menu_api
from app.schemas.brand import BrandCreate
from app.schemas.kebab_point import KebabPointCreate
from app.services.brand_service import create_brand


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
     user1 = await create_user("user")
     owner1 = await create_user("owner1")
     owner2 = await create_user("owner2")
     admin = await create_admin("admin")
     # grand owner privilige to owner user
     print(await admin_api.grant_owner_privileges(owner1.id))
     print(await admin_api.grant_owner_privileges(owner2.id))

     # seedowanie kebabów
     brands = {}
     try:
          with open("app/brands_seed.json", "r", encoding="utf-8") as f:
               brands_list = json.load(f)
               brands = {brand["name"]: brand for brand in brands_list}
          print(f"  - Loaded {len(brands)} brands from JSON")
          
          for brand_name, brand_data in brands.items():
               try:
                    brand_in = BrandCreate(**brand_data)
                    await admin_api.create_brand_for_user(owner1.id, brand_in)
                    print(f"    + Created brand: {brand_name}")
               except Exception as e:
                    # Assuming 400 means already exists or similar
                    print(f"  - Brand {brand_name} already exists")

     except FileNotFoundError:
          print("  - brands_seed.json not found, skipping brand seeding")
     except Exception as e:
          print(f"  - Error loading brands: {e}")

     k_points = {}
     try:
          with open("app/k_points.json", "r", encoding="utf-8") as f:
               k_points_list = json.load(f)
               k_points = {point["name"]: point for point in k_points_list}
          print(f"  - Loaded {len(k_points)} kebab points from JSON")

          for k_point_name, k_point_data in k_points.items():
               try:
                    photos_urls = k_point_data.pop("photos", [])
                    k_point_in = KebabPointCreate(**k_point_data)
                    created_point = await admin_api.create_k_point(k_point_in)
                    print(f"  + Created kebab point: {k_point_name}")

                    if photos_urls and created_point:
                        from app.models.KebabPointPhoto_Model import KebabPointPhoto
                        for url in photos_urls:
                             await KebabPointPhoto.create(url=url, kebab_point=created_point)
                        print(f"    + Added {len(photos_urls)} photos")

               except Exception as e:
                    print(f"  - Error while adding kebab point {e}")
     except FileNotFoundError:
          print("  - k_points.json not found, skipping kebab point seeding")
     except Exception as e:
          print(f"  = Error loading kebab points: {e}")
     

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
app.include_router(menu_api.router)
app.include_router(menu_item.router)
app.include_router(admin_api.router)
app.include_router(secret.router)
app.include_router(auth.router)
# app.include_router(menu_item.router)




