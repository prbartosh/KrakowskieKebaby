import pytest
from unittest.mock import AsyncMock, patch, MagicMock
from fastapi import HTTPException, status, UploadFile
from app.services import brand_service
from app.schemas.brand import BrandCreate
from app.models.Brand_Model import Brand
from app.models.User_Model import User

@pytest.mark.asyncio
async def test_create_brand_success():
    # Setup
    brand_data = BrandCreate(name="Test Brand", description="Desc")
    user = MagicMock(spec=User)
    user.id = 1
    
    mock_brand_instance = MagicMock(spec=Brand)
    mock_brand_instance.owners = MagicMock()
    mock_brand_instance.owners.add = AsyncMock()
    mock_brand_instance.fetch_related = AsyncMock()
    
    with patch("app.models.Brand_Model.Brand.exists", new_callable=AsyncMock) as mock_exists, \
         patch("app.models.Brand_Model.Brand.create", new_callable=AsyncMock) as mock_create:
        
        mock_exists.return_value = False
        mock_create.return_value = mock_brand_instance
        
        # Act
        result = await brand_service.create_brand(brand_data, user)
        
        # Assert
        assert result == mock_brand_instance
        mock_exists.assert_called_once_with(name="Test Brand")
        mock_create.assert_called_once()
        mock_brand_instance.owners.add.assert_called_once_with(user)
        mock_brand_instance.fetch_related.assert_called_once_with('owners')

@pytest.mark.asyncio
async def test_create_brand_already_exists():
    brand_data = BrandCreate(name="Existing Brand", description="Desc")
    user = MagicMock(spec=User)
    
    with patch("app.models.Brand_Model.Brand.exists", new_callable=AsyncMock) as mock_exists:
        mock_exists.return_value = True
        
        with pytest.raises(HTTPException) as exc:
            await brand_service.create_brand(brand_data, user)
        
        assert exc.value.status_code == 400
        assert "already exists" in exc.value.detail

@pytest.mark.asyncio
async def test_create_brand_user_invalid():
    brand_data = BrandCreate(name="Test Brand", description="Desc")
    
    # User is None or no ID
    with patch("app.models.Brand_Model.Brand.exists", new_callable=AsyncMock) as mock_exists:
        mock_exists.return_value = False
        
        with pytest.raises(HTTPException) as exc:
            await brand_service.create_brand(brand_data, None)
        
        assert exc.value.status_code == 400
        assert "User None not found" in exc.value.detail

@pytest.mark.asyncio
async def test_get_brand_obj_by_id_found():
    brand_id = 1
    mock_brand = MagicMock(spec=Brand)
    
    # Mock chain: Brand.get_or_none(id=id).prefetch_related('owners')
    mock_queryset = MagicMock()
    mock_queryset.prefetch_related = AsyncMock(return_value=mock_brand)
    
    with patch("app.models.Brand_Model.Brand.get_or_none") as mock_get:
        mock_get.return_value = mock_queryset
        
        result = await brand_service.get_brand_obj_by_id(brand_id)
        
        assert result == mock_brand
        mock_get.assert_called_once_with(id=brand_id)
        mock_queryset.prefetch_related.assert_called_once_with('owners')

@pytest.mark.asyncio
async def test_get_brand_obj_by_id_not_found():
    brand_id = 99
    
    mock_queryset = MagicMock()
    mock_queryset.prefetch_related = AsyncMock(return_value=None)
    
    with patch("app.models.Brand_Model.Brand.get_or_none") as mock_get:
        mock_get.return_value = mock_queryset
        
        result = await brand_service.get_brand_obj_by_id(brand_id)
        
        assert result is None

@pytest.mark.asyncio
async def test_update_brand_success():
    brand_id = 1
    brand_data = BrandCreate(name="Updated Name", description="Updated Desc")
    
    mock_brand = MagicMock(spec=Brand)
    mock_brand.update_from_dict = MagicMock()
    mock_brand.save = AsyncMock()
    
    # Mock internal get_brand_obj_by_id call via DB mocks
    mock_queryset = MagicMock()
    mock_queryset.prefetch_related = AsyncMock(return_value=mock_brand)
    
    with patch("app.models.Brand_Model.Brand.get_or_none") as mock_get:
        mock_get.return_value = mock_queryset
        
        result = await brand_service.update_brand(brand_id, brand_data)
        
        assert result == mock_brand
        mock_brand.update_from_dict.assert_called_once()
        mock_brand.save.assert_called_once()

@pytest.mark.asyncio
async def test_update_brand_not_found():
    brand_id = 99
    brand_data = BrandCreate(name="U", description="D")
    
    mock_queryset = MagicMock()
    mock_queryset.prefetch_related = AsyncMock(return_value=None)
    
    with patch("app.models.Brand_Model.Brand.get_or_none") as mock_get:
        mock_get.return_value = mock_queryset
        
        with pytest.raises(HTTPException) as exc:
            await brand_service.update_brand(brand_id, brand_data)
        
        assert exc.value.status_code == 404

@pytest.mark.asyncio
async def test_delete_brand_success():
    brand_id = 1
    mock_brand = MagicMock(spec=Brand)
    mock_brand.delete = AsyncMock()
    
    mock_queryset = MagicMock()
    mock_queryset.prefetch_related = AsyncMock(return_value=mock_brand)
    
    with patch("app.models.Brand_Model.Brand.get_or_none") as mock_get:
        mock_get.return_value = mock_queryset
        
        await brand_service.delete_brand(brand_id)
        
        mock_brand.delete.assert_called_once()

@pytest.mark.asyncio
async def test_update_logo_success():
    brand_id = 1
    file_mock = MagicMock(spec=UploadFile)
    
    mock_brand = MagicMock(spec=Brand)
    mock_brand.logo_url = "old_logo.png"
    mock_brand.save = AsyncMock()
    
    mock_queryset = MagicMock()
    mock_queryset.prefetch_related = AsyncMock(return_value=mock_brand)
    
    new_logo_url = "new_logo.png"
    
    with patch("app.models.Brand_Model.Brand.get_or_none") as mock_get, \
         patch("app.services.file_service.save_brand_logo", new_callable=AsyncMock) as mock_save_logo, \
         patch("app.services.file_service.delete_file", new_callable=AsyncMock) as mock_delete_file:
        
        mock_get.return_value = mock_queryset
        mock_save_logo.return_value = new_logo_url
        
        result = await brand_service.update_logo(file_mock, brand_id)
        
        assert result == new_logo_url
        assert mock_brand.logo_url == new_logo_url
        mock_save_logo.assert_called_once_with(file_mock)
        mock_delete_file.assert_called_once_with("old_logo.png")
        mock_brand.save.assert_called_once()

@pytest.mark.asyncio
async def test_delete_logo_success():
    brand_id = 1
    mock_brand = MagicMock(spec=Brand)
    mock_brand.name = "Test"
    mock_brand.logo_url = "logo.png"
    mock_brand.save = AsyncMock()
    
    mock_queryset = MagicMock()
    mock_queryset.prefetch_related = AsyncMock(return_value=mock_brand)
    
    with patch("app.models.Brand_Model.Brand.get_or_none") as mock_get, \
         patch("app.services.file_service.delete_file", new_callable=AsyncMock) as mock_delete_file:
        
        mock_get.return_value = mock_queryset
        
        result = await brand_service.delete_logo(brand_id)
        
        assert "Deleted Test logo" in result
        assert mock_brand.logo_url is None
        mock_delete_file.assert_called_once_with("logo.png")
        mock_brand.save.assert_called_once()
