import pytest
from unittest.mock import AsyncMock, patch, MagicMock
from fastapi import HTTPException, UploadFile
from app.services import product_service
from app.schemas.product_schema import ProductCreate
from app.models import Product, Brand

# --- Test create_product ---
@pytest.mark.asyncio
async def test_create_product_success():
    brand_id = 1
    product_in = ProductCreate(name="Kebab", description="Tasty", base_price=12.0)
    
    mock_brand = MagicMock(spec=Brand)
    mock_product = MagicMock(spec=Product)
    
    with patch("app.services.brand_service.get_brand_obj_by_id", new_callable=AsyncMock) as mock_get_brand, \
         patch("app.models.Product_Model.Product.create", new_callable=AsyncMock) as mock_create:
        
        mock_get_brand.return_value = mock_brand
        mock_create.return_value = mock_product
        
        result = await product_service.create_product(brand_id, product_in)
        
        assert result == mock_product
        mock_get_brand.assert_called_once_with(brand_id)
        mock_create.assert_called_once()
        
        # Check arguments passed to create
        call_kwargs = mock_create.call_args.kwargs
        assert call_kwargs['brand'] == mock_brand
        assert call_kwargs['name'] == "Kebab"

@pytest.mark.asyncio
async def test_create_product_brand_not_found():
    brand_id = 999
    product_in = ProductCreate(name="Kebab", description="Tasty", base_price=12.0)
    
    with patch("app.services.brand_service.get_brand_obj_by_id", new_callable=AsyncMock) as mock_get_brand:
        mock_get_brand.return_value = None
        
        with pytest.raises(HTTPException) as exc:
            await product_service.create_product(brand_id, product_in)
            
        assert exc.value.status_code == 400
        assert "Brand with ID 999 does not exits" in exc.value.detail

# --- Test get_products_obj_by_id ---
@pytest.mark.asyncio
async def test_get_products_obj_by_id_found():
    prod_id = 1
    mock_product = MagicMock(spec=Product)
    
    with patch("app.models.Product_Model.Product.get_or_none", new_callable=AsyncMock) as mock_get:
        mock_get.return_value = mock_product
        
        result = await product_service.get_products_obj_by_id(prod_id)
        
        assert result == mock_product
        mock_get.assert_called_once_with(id=prod_id)

@pytest.mark.asyncio
async def test_get_products_obj_by_id_none():
    prod_id = 999
    
    with patch("app.models.Product_Model.Product.get_or_none", new_callable=AsyncMock) as mock_get:
        mock_get.return_value = None
        
        result = await product_service.get_products_obj_by_id(prod_id)
        
        assert result is None

# --- Test get_products_by_brand ---
@pytest.mark.asyncio
async def test_get_products_by_brand():
    brand_id = 1
    mock_products = [MagicMock(spec=Product)]
    
    mock_queryset = MagicMock()
    mock_queryset.prefetch_related = AsyncMock(return_value=mock_products)
    
    with patch("app.models.Product_Model.Product.filter") as mock_filter:
        mock_filter.return_value = mock_queryset
        
        result = await product_service.get_products_by_brand(brand_id)
        
        assert result == mock_products
        mock_filter.assert_called_once_with(brand_id=brand_id)
        mock_queryset.prefetch_related.assert_called_once_with("brand")

# --- Test update_photo ---
@pytest.mark.asyncio
async def test_update_photo_success_no_old_photo():
    prod_id = 1
    file_mock = MagicMock(spec=UploadFile)
    
    mock_product = MagicMock(spec=Product)
    mock_product.photo_url = None
    mock_product.save = AsyncMock()
    
    new_url = "http://new.photo"
    
    with patch("app.services.product_service.get_products_obj_by_id", new_callable=AsyncMock) as mock_get_prod, \
         patch("app.services.file_service.save_product_photo", new_callable=AsyncMock) as mock_save_photo, \
         patch("app.services.file_service.delete_file", new_callable=AsyncMock) as mock_del_file:
        
        mock_get_prod.return_value = mock_product
        mock_save_photo.return_value = new_url
        
        result = await product_service.update_photo(prod_id, file_mock)
        
        assert result == new_url
        assert mock_product.photo_url == new_url
        mock_product.save.assert_called_once()
        mock_del_file.assert_not_called()

@pytest.mark.asyncio
async def test_update_photo_success_with_old_photo():
    prod_id = 1
    file_mock = MagicMock(spec=UploadFile)
    
    mock_product = MagicMock(spec=Product)
    mock_product.photo_url = "old_url"
    mock_product.save = AsyncMock()
    
    new_url = "http://new.photo"
    
    with patch("app.services.product_service.get_products_obj_by_id", new_callable=AsyncMock) as mock_get_prod, \
         patch("app.services.file_service.save_product_photo", new_callable=AsyncMock) as mock_save_photo, \
         patch("app.services.file_service.delete_file", new_callable=AsyncMock) as mock_del_file:
        
        mock_get_prod.return_value = mock_product
        mock_save_photo.return_value = new_url
        
        result = await product_service.update_photo(prod_id, file_mock)
        
        assert result == new_url
        assert mock_product.photo_url == new_url
        mock_del_file.assert_called_once_with("old_url")

@pytest.mark.asyncio
async def test_update_photo_product_not_found():
    prod_id = 999
    file_mock = MagicMock(spec=UploadFile)
    
    with patch("app.services.product_service.get_products_obj_by_id", new_callable=AsyncMock) as mock_get_prod:
        mock_get_prod.return_value = None
        
        with pytest.raises(HTTPException) as exc:
            await product_service.update_photo(prod_id, file_mock)
            
        assert exc.value.status_code == 400
        assert "products doesn't exists" in exc.value.detail

# --- Test delete_photo ---
@pytest.mark.asyncio
async def test_delete_photo_success():
    prod_id = 1
    
    mock_product = MagicMock(spec=Product)
    mock_product.name = "TestProd"
    mock_product.photo_url = "some_url"
    mock_product.save = AsyncMock()
    
    with patch("app.services.product_service.get_products_obj_by_id", new_callable=AsyncMock) as mock_get_prod, \
         patch("app.services.file_service.delete_file", new_callable=AsyncMock) as mock_del_file:
        
        mock_get_prod.return_value = mock_product
        
        result = await product_service.delete_photo(prod_id)
        
        assert "Deleted TestProd photo" in result
        assert mock_product.photo_url is None
        mock_del_file.assert_called_once_with("some_url")
        mock_product.save.assert_called_once()

@pytest.mark.asyncio
async def test_delete_photo_no_photo():
    prod_id = 1
    
    mock_product = MagicMock(spec=Product)
    mock_product.photo_url = None
    
    with patch("app.services.product_service.get_products_obj_by_id", new_callable=AsyncMock) as mock_get_prod, \
         patch("app.services.file_service.delete_file", new_callable=AsyncMock) as mock_del_file:
        
        mock_get_prod.return_value = mock_product
        
        result = await product_service.delete_photo(prod_id)
        
        assert result == "no products photo"
        mock_del_file.assert_not_called()

@pytest.mark.asyncio
async def test_delete_photo_not_found():
    prod_id = 999
    
    with patch("app.services.product_service.get_products_obj_by_id", new_callable=AsyncMock) as mock_get_prod:
        mock_get_prod.return_value = None
        
        with pytest.raises(HTTPException) as exc:
            await product_service.delete_photo(prod_id)
            
        assert exc.value.status_code == 400
