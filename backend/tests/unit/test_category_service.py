import pytest
from unittest.mock import AsyncMock, patch, MagicMock
from fastapi import HTTPException
from app.services import category_service
from app.schemas.category_schema import CategoryCreate, CategoryUpdate
from app.models import Category, Menu

# --- Test create_category ---
@pytest.mark.asyncio
async def test_create_category_success():
    category_data = CategoryCreate(name="Starters")
    menu_id = 1
    
    mock_menu = MagicMock(spec=Menu)
    mock_category = MagicMock(spec=Category)
    mock_category.fetch_related = AsyncMock()
    
    with patch("app.models.Menu_Model.Menu.get_or_none", new_callable=AsyncMock) as mock_get_menu, \
         patch("app.models.Category_Model.Category.exists", new_callable=AsyncMock) as mock_exists, \
         patch("app.models.Category_Model.Category.create", new_callable=AsyncMock) as mock_create:
        
        mock_get_menu.return_value = mock_menu
        mock_exists.return_value = False
        mock_create.return_value = mock_category
        
        result = await category_service.create_category(category_data, menu_id)
        
        assert result == mock_category
        mock_get_menu.assert_called_once_with(id=menu_id)
        mock_exists.assert_called_once_with(menu_id=menu_id, name="Starters")
        mock_create.assert_called_once()
        mock_category.fetch_related.assert_called_once_with('menu_items')

@pytest.mark.asyncio
async def test_create_category_menu_not_found():
    category_data = CategoryCreate(name="Starters")
    menu_id = 999
    
    with patch("app.models.Menu_Model.Menu.get_or_none", new_callable=AsyncMock) as mock_get_menu:
        mock_get_menu.return_value = None
        
        with pytest.raises(HTTPException) as exc:
            await category_service.create_category(category_data, menu_id)
            
        assert exc.value.status_code == 404
        assert "Menu not found" in exc.value.detail

@pytest.mark.asyncio
async def test_create_category_duplicate_name():
    category_data = CategoryCreate(name="Starters")
    menu_id = 1
    mock_menu = MagicMock(spec=Menu)
    
    with patch("app.models.Menu_Model.Menu.get_or_none", new_callable=AsyncMock) as mock_get_menu, \
         patch("app.models.Category_Model.Category.exists", new_callable=AsyncMock) as mock_exists:
        
        mock_get_menu.return_value = mock_menu
        mock_exists.return_value = True
        
        with pytest.raises(HTTPException) as exc:
            await category_service.create_category(category_data, menu_id)
            
        assert exc.value.status_code == 400
        assert "already exists" in exc.value.detail

# --- Test get_category_by_id ---
@pytest.mark.asyncio
async def test_get_category_by_id_found():
    cat_id = 1
    mock_category = MagicMock(spec=Category)
    
    mock_queryset = MagicMock()
    mock_queryset.prefetch_related = AsyncMock(return_value=mock_category)
    
    with patch("app.models.Category_Model.Category.get_or_none") as mock_get:
        mock_get.return_value = mock_queryset
        
        result = await category_service.get_category_by_id(cat_id)
        
        assert result == mock_category
        mock_get.assert_called_once_with(id=cat_id)

@pytest.mark.asyncio
async def test_get_category_by_id_not_found():
    cat_id = 999
    mock_queryset = MagicMock()
    mock_queryset.prefetch_related = AsyncMock(return_value=None)
    
    with patch("app.models.Category_Model.Category.get_or_none") as mock_get:
        mock_get.return_value = mock_queryset
        
        with pytest.raises(HTTPException) as exc:
            await category_service.get_category_by_id(cat_id)
            
        assert exc.value.status_code == 404

# --- Test update_category ---
@pytest.mark.asyncio
async def test_update_category_success_rename():
    cat_id = 1
    cat_update = CategoryUpdate(name="New Name")
    
    mock_category = MagicMock(spec=Category)
    mock_category.name = "Old Name"
    mock_category.menu_id = 10
    mock_category.save = AsyncMock()
    mock_category.fetch_related = AsyncMock()
    
    mock_queryset = MagicMock()
    mock_queryset.prefetch_related = AsyncMock(return_value=mock_category)
    
    with patch("app.models.Category_Model.Category.get_or_none") as mock_get, \
         patch("app.models.Category_Model.Category.exists", new_callable=AsyncMock) as mock_exists:
        
        mock_get.return_value = mock_queryset
        mock_exists.return_value = False
        
        result = await category_service.update_category(cat_id, cat_update)
        
        assert result == mock_category
        assert mock_category.name == "New Name"
        mock_exists.assert_called_once_with(menu_id=10, name="New Name")
        mock_category.save.assert_called_once()
        mock_category.fetch_related.assert_called_once_with("menu_items__tags")

@pytest.mark.asyncio
async def test_update_category_duplicate_name():
    cat_id = 1
    cat_update = CategoryUpdate(name="New Name")
    
    mock_category = MagicMock(spec=Category)
    mock_category.name = "Old Name"
    mock_category.menu_id = 10
    
    mock_queryset = MagicMock()
    mock_queryset.prefetch_related = AsyncMock(return_value=mock_category)
    
    with patch("app.models.Category_Model.Category.get_or_none") as mock_get, \
         patch("app.models.Category_Model.Category.exists", new_callable=AsyncMock) as mock_exists:
        
        mock_get.return_value = mock_queryset
        mock_exists.return_value = True
        
        with pytest.raises(HTTPException) as exc:
            await category_service.update_category(cat_id, cat_update)
            
        assert exc.value.status_code == 400
        assert "already exists" in exc.value.detail

@pytest.mark.asyncio
async def test_update_category_same_name():
    cat_id = 1
    cat_update = CategoryUpdate(name="Same Name")
    
    mock_category = MagicMock(spec=Category)
    mock_category.name = "Same Name"
    mock_category.menu_id = 10
    mock_category.save = AsyncMock()
    mock_category.fetch_related = AsyncMock()
    
    mock_queryset = MagicMock()
    mock_queryset.prefetch_related = AsyncMock(return_value=mock_category)
    
    with patch("app.models.Category_Model.Category.get_or_none") as mock_get, \
         patch("app.models.Category_Model.Category.exists", new_callable=AsyncMock) as mock_exists:
        
        mock_get.return_value = mock_queryset
        
        await category_service.update_category(cat_id, cat_update)
        
        # Should not check exists if name is same
        mock_exists.assert_not_called()
        mock_category.save.assert_called_once()

# --- Test delete_category ---
@pytest.mark.asyncio
async def test_delete_category_success():
    cat_id = 1
    mock_category = MagicMock(spec=Category)
    mock_category.delete = AsyncMock()
    
    with patch("app.models.Category_Model.Category.get_or_none", new_callable=AsyncMock) as mock_get:
        mock_get.return_value = mock_category
        
        await category_service.delete_category(cat_id)
        
        mock_category.delete.assert_called_once()

@pytest.mark.asyncio
async def test_delete_category_not_found():
    cat_id = 999
    
    with patch("app.models.Category_Model.Category.get_or_none", new_callable=AsyncMock) as mock_get:
        mock_get.return_value = None
        
        with pytest.raises(HTTPException) as exc:
            await category_service.delete_category(cat_id)
            
        assert exc.value.status_code == 404
