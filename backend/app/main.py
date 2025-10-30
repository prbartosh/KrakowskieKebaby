from fastapi import FastAPI
from tortoise.contrib.fastapi import register_tortoise
import os
from dotenv import load_dotenv
from pydantic import BaseModel




load_dotenv()

app = FastAPI(title="KebabFinder API")

register_tortoise(
    app,
    db_url=
)

@app.get("/")
def root():
    return {"key": "value"}


