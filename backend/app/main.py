from fastapi import FastAPI
from tortoise.contrib.fastapi import register_tortoise
import os
from dotenv import load_dotenv

load_dotenv()

app = FastAPI(title="KebabFinder API")

@app.get("/")
def root():
    return {"message": "Hello from FastAPI!"}

@app.get("/health")
async def health():
    return {"status": "ok"}

# # Konfiguracja bazy
# register_tortoise(
#     app,
#     db_url=os.getenv("DATABASE_URL"),
#     modules={"models": ["app.models"]},
#     generate_schemas=True,
#     add_exception_handlers=True,
# )
