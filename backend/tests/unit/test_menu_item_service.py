import pytest
from unittest.mock import AsyncMock, patch, MagicMock
from fastapi import HTTPException, UploadFile
from app.services import menu_item_service
from app.schemas.menu_item_schema import MenuItemCreate
from app.models import MenuItem, Category, Product, Tag

# --- Test create_menu_item ---
@pytest.mark.asyncio
async def test_create_menu_item_success():
    category_id = 1
    item_data = MenuItemCreate(product_id=10, price=15.0, is_available=True, tags=["spicy"])
    
    mock_category = MagicMock(spec=Category)
    mock_category.menu.brand.id = 5
    
    mock_product = MagicMock(spec=Product)
    mock_product.brand.id = 5
    mock_product.base_price = 10.0
    
    mock_menu_item = MagicMock(spec=MenuItem)
    mock_menu_item.tags = MagicMock()
    mock_menu_item.tags.add = AsyncMock()
    mock_menu_item.fetch_related = AsyncMock()
    
    mock_tag = MagicMock(spec=Tag)
    
    with patch("app.models.Category_Model.Category.get_or_none") as mock_get_cat, \
         patch("app.models.Product_Model.Product.get_or_none") as mock_get_prod, \
         patch("app.models.MenuItem_Model.MenuItem.create", new_callable=AsyncMock) as mock_create_item, \
         patch("app.models.Tag_Model.Tag.get_or_create", new_callable=AsyncMock) as mock_get_tag:
         
        # Setup querysets for prefetch
        mock_cat_qs = MagicMock()
        mock_cat_qs.prefetch_related = AsyncMock(return_value=mock_category)
        mock_get_cat.return_value = mock_cat_qs
        
        mock_prod_qs = MagicMock()
        mock_prod_qs.prefetch_related = AsyncMock(return_value=mock_product)
        mock_get_prod.return_value = mock_prod_qs
        
        mock_create_item.return_value = mock_menu_item
        mock_get_tag.return_value = (mock_tag, True)
        
        # Act
        result = await menu_item_service.create_menu_item(category_id, item_data)
        
        # Assert
        assert result == mock_menu_item
        mock_create_item.assert_called_once()
        assert mock_create_item.call_args.kwargs['price'] == 15.0
        
        mock_get_tag.assert_called_once_with(name="spicy")
        mock_menu_item.tags.add.assert_called_once_with(mock_tag)
        mock_menu_item.fetch_related.assert_called_once()

@pytest.mark.asyncio
async def test_create_menu_item_brand_mismatch():
    category_id = 1
    item_data = MenuItemCreate(product_id=10, price=15.0)
    
    mock_category = MagicMock(spec=Category)
    mock_category.menu.brand.id = 5
    
    mock_product = MagicMock(spec=Product)
    mock_product.brand.id = 6 # Mismatch
    
    with patch("app.models.Category_Model.Category.get_or_none") as mock_get_cat, \
         patch("app.models.Product_Model.Product.get_or_none") as mock_get_prod:
         
        mock_cat_qs = MagicMock()
        mock_cat_qs.prefetch_related = AsyncMock(return_value=mock_category)
        mock_get_cat.return_value = mock_cat_qs
        
        mock_prod_qs = MagicMock()
        mock_prod_qs.prefetch_related = AsyncMock(return_value=mock_product)
        mock_get_prod.return_value = mock_prod_qs
        
        with pytest.raises(HTTPException) as exc:
            await menu_item_service.create_menu_item(category_id, item_data)
            
        assert exc.value.status_code == 400
        assert "Brand" in exc.value.detail

@pytest.mark.asyncio
async def test_create_menu_item_fallback_price():
    category_id = 1
    item_data = MenuItemCreate(product_id=10, price=None) # No price provided
    
    mock_category = MagicMock(spec=Category)
    mock_category.menu.brand.id = 5
    
    mock_product = MagicMock(spec=Product)
    mock_product.brand.id = 5
    mock_product.base_price = 20.0 # Should use this
    
    mock_menu_item = MagicMock(spec=MenuItem)
    mock_menu_item.tags = MagicMock()
    mock_menu_item.fetch_related = AsyncMock()
    
    with patch("app.models.Category_Model.Category.get_or_none") as mock_get_cat, \
         patch("app.models.Product_Model.Product.get_or_none") as mock_get_prod, \
         patch("app.models.MenuItem_Model.MenuItem.create", new_callable=AsyncMock) as mock_create_item:
        
        mock_cat_qs = MagicMock()
        mock_cat_qs.prefetch_related = AsyncMock(return_value=mock_category)
        mock_get_cat.return_value = mock_cat_qs
        
        mock_prod_qs = MagicMock()
        mock_prod_qs.prefetch_related = AsyncMock(return_value=mock_product)
        mock_get_prod.return_value = mock_prod_qs
        
        mock_create_item.return_value = mock_menu_item
        
        await menu_item_service.create_menu_item(category_id, item_data)
        
        assert mock_create_item.call_args.kwargs['price'] == 20.0

# --- Test update_menu_item ---
@pytest.mark.asyncio
async def test_update_menu_item_tags():
    item_id = 1
    item_data = MenuItemCreate(product_id=10, price=None, tags=["newtag"])
    
    mock_item = MagicMock(spec=MenuItem)
    mock_item.tags = MagicMock()
    mock_item.tags.clear = AsyncMock()
    mock_item.tags.add = AsyncMock()
    mock_item.save = AsyncMock()
    mock_item.fetch_related = AsyncMock()
    
    mock_tag = MagicMock(spec=Tag)
    
    with patch("app.models.MenuItem_Model.MenuItem.get_or_none") as mock_get, \
         patch("app.models.Tag_Model.Tag.get_or_create", new_callable=AsyncMock) as mock_get_tag:
         
        mock_qs = MagicMock()
        mock_qs.prefetch_related = AsyncMock(return_value=mock_item)
        mock_get.return_value = mock_qs
        
        mock_get_tag.return_value = (mock_tag, True)
        
        result = await menu_item_service.update_menu_item(item_id, item_data)
        
        mock_item.tags.clear.assert_called_once()
        mock_get_tag.assert_called_once_with(name="newtag")
        mock_item.tags.add.assert_called_once_with(mock_tag)
        mock_item.save.assert_called_once()

# --- Test upload_menu_item_image ---
@pytest.mark.asyncio
async def test_upload_menu_item_image_success():
    item_id = 1
    file_mock = MagicMock(spec=UploadFile)
    
    mock_item = MagicMock(spec=MenuItem)
    mock_item.product = MagicMock(spec=Product)
    mock_item.product.photo_url = "old.png"
    mock_item.product.save = AsyncMock()
    
    new_url = "new.png"
    
    with patch("app.models.MenuItem_Model.MenuItem.get_or_none") as mock_get, \
         patch("app.services.file_service.save_product_photo", new_callable=AsyncMock) as mock_save, \
         patch("app.services.file_service.delete_file", new_callable=AsyncMock) as mock_del:
         
        mock_qs = MagicMock()
        mock_qs.prefetch_related = AsyncMock(return_value=mock_item)
        mock_get.return_value = mock_qs
        
        mock_save.return_value = new_url
        
        result = await menu_item_service.upload_menu_item_image(item_id, file_mock)
        
        assert result == new_url
        assert mock_item.product.photo_url == new_url
        mock_del.assert_called_once_with("old.png")
        mock_item.product.save.assert_called_once()

# --- Test delete_menu_item_tag ---
@pytest.mark.asyncio
async def test_delete_menu_item_tag_found():
    item_id = 1
    tag_id = 5
    
    mock_tag = MagicMock(spec=Tag)
    mock_tag.id = 5
    
    mock_item = MagicMock(spec=MenuItem)
    # Simulate async iterator or list for tags?
    # Tortoise ManyToManyRelation is usually async iterable or we can mock the list if accessed directly
    # Code uses: `for tag in item.tags:` which implies it's iterable. 
    # If using prefetch_related, item.tags might be a list or a relation manager that is iterable
    mock_item.tags = [mock_tag] 
    
    # But later it calls `await item.tags.remove(tag_to_remove)`. 
    # So `item.tags` must have a `remove` method.
    # This is tricky with Mocks. A list doesn't have `remove` (async) usually in ORM.
    # Let's create a hybrid mock.
    
    mock_tags_manager = MagicMock()
    mock_tags_manager.__iter__.return_value = [mock_tag]
    mock_tags_manager.remove = AsyncMock()
    
    mock_item.tags = mock_tags_manager
    mock_item.fetch_related = AsyncMock()
    
    with patch("app.models.MenuItem_Model.MenuItem.get_or_none") as mock_get:
        mock_qs = MagicMock()
        mock_qs.prefetch_related = AsyncMock(return_value=mock_item)
        mock_get.return_value = mock_qs
        
        await menu_item_service.delete_menu_item_tag(item_id, tag_id)
        
        mock_tags_manager.remove.assert_called_once_with(mock_tag)

@pytest.mark.asyncio
async def test_delete_menu_item_tag_not_found_in_list():
    item_id = 1
    tag_id = 99
    
    mock_tag = MagicMock(spec=Tag)
    mock_tag.id = 5
    
    mock_tags_manager = MagicMock()
    mock_tags_manager.__iter__.return_value = [mock_tag]
    
    mock_item = MagicMock(spec=MenuItem)
    mock_item.tags = mock_tags_manager
    
    with patch("app.models.MenuItem_Model.MenuItem.get_or_none") as mock_get:
        mock_qs = MagicMock()
        mock_qs.prefetch_related = AsyncMock(return_value=mock_item)
        mock_get.return_value = mock_qs
        
        with pytest.raises(HTTPException) as exc:
            await menu_item_service.delete_menu_item_tag(item_id, tag_id)
            
        assert exc.value.status_code == 404
        assert "Tag not found" in exc.value.detail
