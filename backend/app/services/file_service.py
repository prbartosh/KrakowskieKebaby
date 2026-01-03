import shutil
import os
from pathlib import Path
from uuid import uuid4
from fastapi import UploadFile, HTTPException, status

# where files are stored
UPLOAD_ROOT = Path("storage")
AVATAR_DIR = UPLOAD_ROOT / "profile"
MENU_ITEM_DIR = UPLOAD_ROOT / "menu_items"
BRAND_LOGO = UPLOAD_ROOT / "brand_logo"

AVATAR_DIR.mkdir(parents=True, exist_ok=True)
MENU_ITEM_DIR.mkdir(parents=True, exist_ok=True)
BRAND_LOGO.mkdir(parents=True, exist_ok=True)

ALLOWED_EXTENSIONS = {".jpg", ".jpeg", ".png", ".webp"}

def validate_image(file: UploadFile) -> str:
    # get extension
    file_ext = os.path.splitext(file.filename)[1].lower()
    # check extension
    if file_ext not in ALLOWED_EXTENSIONS:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="File must be an image"
        )
    return file_ext

async def save_avatar(file: UploadFile) -> str:
    # saves file to disk and return the realtive URL path
    file_ext = validate_image(file)
    new_filename = f"{uuid4()}{file_ext}"
    file_path = AVATAR_DIR / new_filename
    try: 
        with open(file_path, "wb") as buffer:
            shutil.copyfileobj(file.file, buffer)
    except Exception:
        raise HTTPException(status_code=500, detail="Could not save image")
    # URL path that frontend will use
    return f"/static/profile/{new_filename}"

async def save_brand_logo(file: UploadFile) -> str:
    file_ext = validate_image(file)
    new_filename = f"{uuid4()}{file_ext}"
    file_path = BRAND_LOGO / new_filename
    try:
        with open(file_path, "wb") as buffer:
            shutil.copyfileobj(file.file, buffer)
    except Exception:
        raise HTTPException(status_code=500, detail="Could not save imgame")
    return f"/static/brand_logo/{new_filename}"

async def save_menu_item(file: UploadFile) -> str:
    file_ext = validate_image(file)
    new_filename = f"{uuid4()}{file_ext}"
    file_path = MENU_ITEM_DIR / new_filename
    try:
        with open(file_path, "wb") as buffer:
            shutil.copyfileobj(file.file, buffer)
    except Exception:
        raise HTTPException(status_code=500, detail="Could not save image")
    return f"/static/menu_items/{new_filename}"

async def delete_file(file_path: str):
    if not file_path:
        return
    
    relative_path = file_path.replace("/static/", "")
    full_path = UPLOAD_ROOT / relative_path
    if full_path.exists():
        os.remove(full_path)
        
    