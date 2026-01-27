from contextlib import asynccontextmanager
from fastapi import FastAPI
import sentry_sdk
from app.core.config import TORTOISE_ORM, SENTRY_DSN, ENVIRONMENT

if SENTRY_DSN:
    sentry_sdk.init(
        dsn=SENTRY_DSN,
        environment=ENVIRONMENT,
        # Set traces_sample_rate to 1.0 to capture 100%
        # of transactions for performance monitoring.
        traces_sample_rate=1.0,
        send_default_pii=True,
    )

from fastapi.staticfiles import StaticFiles
from fastapi.middleware.cors import CORSMiddleware
from tortoise.contrib.fastapi import register_tortoise

from app.core.config import TORTOISE_ORM
from app.services.file_service import UPLOAD_ROOT
from app.services.seeding import run_seeding
from app.api.endpoints import (
    admin_api, brand_api, kebab_point_api, users, auth, secret, 
    menu_item, products, menu_api, reviews_api
)

@asynccontextmanager
async def lifespan(app: FastAPI):
    # Abstraction: Seeding logic moved to app.services.seeding
    await run_seeding()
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
app.include_router(reviews_api.router)
app.include_router(products.router)
app.include_router(menu_api.router)
app.include_router(menu_item.router)
app.include_router(admin_api.router)
app.include_router(secret.router)
app.include_router(auth.router)

@app.get("/sentry-debug")
async def trigger_error():
    division_by_zero = 1/0