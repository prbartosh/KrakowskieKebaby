from fastapi import FastAPI
from tortoise.contrib.fastapi import register_tortoise
import os
from dotenv import load_dotenv
from pydantic import BaseModel

from core.config import TORTOISE_ORM

app = FastAPI(title="KebabFinder API")

register_tortoise(
    app,
    config=TORTOISE_ORM,
    generate_schemas=True,
    add_exception_handlers=True,
)

@app.get("/")
def root():
    return {"key": "value"}

