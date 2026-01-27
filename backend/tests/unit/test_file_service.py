import pytest
from unittest.mock import MagicMock, patch, mock_open
from fastapi import HTTPException, UploadFile
from app.services import file_service
import os

# --- Test validate_image ---
def test_validate_image_valid():
    file = MagicMock(spec=UploadFile)
    file.filename = "image.png"
    ext = file_service.validate_image(file)
    assert ext == ".png"

def test_validate_image_invalid():
    file = MagicMock(spec=UploadFile)
    file.filename = "script.exe"
    with pytest.raises(HTTPException) as exc:
        file_service.validate_image(file)
    assert exc.value.status_code == 400
    assert "File must be an image" in exc.value.detail

# --- Test save_avatar ---
@pytest.mark.asyncio
async def test_save_avatar_success():
    file = MagicMock(spec=UploadFile)
    file.filename = "pic.jpg"
    file.file = MagicMock()
    
    with patch("app.services.file_service.uuid4", return_value="uuid-123"), \
         patch("builtins.open", mock_open()) as mocked_file, \
         patch("shutil.copyfileobj") as mock_copy:
        
        result = await file_service.save_avatar(file)
        
        assert result == "/static/profile/uuid-123.jpg"
        mocked_file.assert_called_once()
        mock_copy.assert_called_once()

@pytest.mark.asyncio
async def test_save_avatar_fail():
    file = MagicMock(spec=UploadFile)
    file.filename = "pic.jpg"
    
    with patch("builtins.open", mock_open()) as mocked_file:
        mocked_file.side_effect = Exception("Disk error")
        
        with pytest.raises(HTTPException) as exc:
            await file_service.save_avatar(file)
            
        assert exc.value.status_code == 500
        assert "Could not save image" in exc.value.detail

# --- Test save_brand_logo ---
@pytest.mark.asyncio
async def test_save_brand_logo_success():
    file = MagicMock(spec=UploadFile)
    file.filename = "logo.png"
    file.file = MagicMock()
    
    with patch("app.services.file_service.uuid4", return_value="uuid-brand"), \
         patch("builtins.open", mock_open()) as mocked_file, \
         patch("shutil.copyfileobj") as mock_copy:
        
        result = await file_service.save_brand_logo(file)
        
        assert result == "/static/brand_logo/uuid-brand.png"
        mocked_file.assert_called_once()
        mock_copy.assert_called_once()

# --- Test save_product_photo ---
@pytest.mark.asyncio
async def test_save_product_photo_success():
    file = MagicMock(spec=UploadFile)
    file.filename = "prod.webp"
    file.file = MagicMock()
    
    with patch("app.services.file_service.uuid4", return_value="uuid-prod"), \
         patch("builtins.open", mock_open()) as mocked_file, \
         patch("shutil.copyfileobj") as mock_copy:
        
        result = await file_service.save_product_photo(file)
        
        assert result == "/static/products/uuid-prod.webp"
        mocked_file.assert_called_once()
        mock_copy.assert_called_once()

# --- Test save_k_point_photo ---
@pytest.mark.asyncio
async def test_save_k_point_photo_success():
    file = MagicMock(spec=UploadFile)
    file.filename = "point.jpeg"
    file.file = MagicMock()
    
    with patch("app.services.file_service.uuid4", return_value="uuid-point"), \
         patch("builtins.open", mock_open()) as mocked_file, \
         patch("shutil.copyfileobj") as mock_copy:
        
        result = await file_service.save_k_point_photo(file)
        
        assert result == "/static/k_point_photo/uuid-point.jpeg"
        mocked_file.assert_called_once()
        mock_copy.assert_called_once()

@pytest.mark.asyncio
async def test_save_k_point_photo_fail():
    file = MagicMock(spec=UploadFile)
    file.filename = "point.jpeg"
    
    with patch("builtins.open", side_effect=Exception("Error")):
        with pytest.raises(HTTPException) as exc:
            await file_service.save_k_point_photo(file)
        assert exc.value.status_code == 500

# --- Test delete_file ---
@pytest.mark.asyncio
async def test_delete_file_exists():
    path_str = "/static/profile/uuid-123.jpg"
    
    # Mock Path.exists to return True
    with patch("pathlib.Path.exists", return_value=True), \
         patch("os.remove") as mock_remove:
        
        await file_service.delete_file(path_str)
        
        mock_remove.assert_called_once()
        # Check args roughly or use specific path construction knowledge if needed
        # args[0] should be UPLOAD_ROOT / "profile/uuid-123.jpg"

@pytest.mark.asyncio
async def test_delete_file_not_exists():
    path_str = "/static/profile/uuid-123.jpg"
    
    with patch("pathlib.Path.exists", return_value=False), \
         patch("os.remove") as mock_remove:
        
        await file_service.delete_file(path_str)
        
        mock_remove.assert_not_called()

@pytest.mark.asyncio
async def test_delete_file_empty_path():
    await file_service.delete_file(None)
    with patch("os.remove") as mock_remove:
         mock_remove.assert_not_called()
