import shutil
import os
from pathlib import Path
from uuid import uuid4
from fastapi import UploadFile, HTTPException, status

# where files are stored
UPLOAD_ROOT = Path("../../../storage")
AVATAR_DIR = UPLOAD_ROOT / "profile_pic"

PROFILE_PIC_DIR.mkdir(parents=True, exists_ok=True)

ALLOWED_EXTENSIONS = {".jpg", ".jpeg", ".png", ".webp"}

def validate_image(file: UploadFile) -> str:
    # check extension
    file_ext = os.path.splitext(file.filename)[1].lower()
    if file_ext not in ALLOWED_EXTENSIONS:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="File must be an image"
        )
    return file_ext

async def save_avatar(file: UploadFile) -> str:
    # saves file to disk and return the realtive URL path
    file_ext = validate_image(file)

    # generate unique filename (UUID)
    new_filename = f"{uuid4}{file_ext}"
    file_path = AVATAR_DIR / new_filename

    try: 
        with open(file_path, "wb") as buffer:
            shutil.copyfileobj(file.file, buffer)
    except Exception:
        raise HTTPException(status_code=500, detail="Could not save image")
    
    # URL path that frontend will use
    return f"/static/profile_pic/{new_filename}"