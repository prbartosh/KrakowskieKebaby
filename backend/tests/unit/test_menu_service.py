import pytest
from unittest.mock import AsyncMock, patch, MagicMock
from fastapi import HTTPException
from app.services import menu_service
from app.schemas.menu_schema import MenuCreate, MenuUpdate
from app.models import Menu, Brand, KebabPoint

# --- Test create_menu ---
@pytest.mark.asyncio
async def test_create_menu_success():
    # Setup
    menu_data = MenuCreate(name="Test Menu", description="A yummy menu")
    brand_id = 1
    
    mock_brand = MagicMock(spec=Brand)
    mock_menu = MagicMock(spec=Menu)
    mock_menu.id = 100
    
    # Mock brand_service.get_brand_obj_by_id
    with patch("app.services.brand_service.get_brand_obj_by_id", new_callable=AsyncMock) as mock_get_brand, \
         patch("app.models.Menu_Model.Menu.create", new_callable=AsyncMock) as mock_menu_create, \
         patch("app.models.KebabPoint_Model.KebabPoint.filter") as mock_kp_filter:
         
        mock_get_brand.return_value = mock_brand
        mock_menu_create.return_value = mock_menu
        
        # Mock KebabPoint.filter(brand_id=..., menu=None).update(menu_id=...)
        mock_queryset = MagicMock()
        mock_queryset.update = AsyncMock()
        mock_kp_filter.return_value = mock_queryset
        
        # Act
        result = await menu_service.create_menu(menu_data, brand_id)
        
        # Assert
        assert result == mock_menu
        mock_get_brand.assert_called_once_with(brand_id)
        mock_menu_create.assert_called_once()
        # Verify kwargs sent to create (ignoring **dump specifics if easier, or check specific fields)
        # Checking that 'brand' was passed correctly
        call_kwargs = mock_menu_create.call_args.kwargs
        assert call_kwargs['brand'] == mock_brand
        
        mock_kp_filter.assert_called_once_with(brand_id=brand_id, menu=None)
        mock_queryset.update.assert_called_once_with(menu_id=mock_menu.id)

@pytest.mark.asyncio
async def test_create_menu_brand_not_found():
    menu_data = MenuCreate(name="Test Menu", description="Desc")
    brand_id = 999
    
    with patch("app.services.brand_service.get_brand_obj_by_id", new_callable=AsyncMock) as mock_get_brand:
        mock_get_brand.return_value = None
        
        with pytest.raises(HTTPException) as exc:
            await menu_service.create_menu(menu_data, brand_id)
        
        assert exc.value.status_code == 404
        assert "Brand not found" in exc.value.detail

# --- Test get_menu_by_id ---
@pytest.mark.asyncio
async def test_get_menu_by_id_found():
    menu_id = 100
    mock_menu = MagicMock(spec=Menu)
    
    # Mock Menu.get_or_none(id=menu_id).prefetch_related(...)
    mock_queryset = MagicMock()
    mock_queryset.prefetch_related = AsyncMock(return_value=mock_menu)
    
    with patch("app.models.Menu_Model.Menu.get_or_none") as mock_get:
        mock_get.return_value = mock_queryset
        
        result = await menu_service.get_menu_by_id(menu_id)
        
        assert result == mock_menu
        mock_get.assert_called_once_with(id=menu_id)
        mock_queryset.prefetch_related.assert_called_once()

@pytest.mark.asyncio
async def test_get_menu_by_id_not_found():
    menu_id = 999
    
    mock_queryset = MagicMock()
    mock_queryset.prefetch_related = AsyncMock(return_value=None)
    
    with patch("app.models.Menu_Model.Menu.get_or_none") as mock_get:
        mock_get.return_value = mock_queryset
        
        with pytest.raises(HTTPException) as exc:
            await menu_service.get_menu_by_id(menu_id)
            
        assert exc.value.status_code == 404
        assert "Menu not found" in exc.value.detail

# --- Test get_menus_by_brand ---
@pytest.mark.asyncio
async def test_get_menus_by_brand_found():
    brand_id = 1
    mock_brand = MagicMock(spec=Brand)
    mock_menus_list = [MagicMock(spec=Menu), MagicMock(spec=Menu)]
    
    # Brand.get_or_none
    with patch("app.models.Brand_Model.Brand.get_or_none", new_callable=AsyncMock) as mock_get_brand:
        mock_get_brand.return_value = mock_brand
        
        # Menu.filter(...).prefetch_related(...)
        mock_queryset = MagicMock()
        mock_queryset.prefetch_related = AsyncMock(return_value=mock_menus_list)
        
        with patch("app.models.Menu_Model.Menu.filter") as mock_filter:
            mock_filter.return_value = mock_queryset
            
            result = await menu_service.get_menus_by_brand(brand_id)
            
            assert result == mock_menus_list
            mock_get_brand.assert_called_once_with(id=brand_id)
            mock_filter.assert_called_once_with(brand_id=brand_id)

@pytest.mark.asyncio
async def test_get_menus_by_brand_brand_not_found():
    brand_id = 999
    with patch("app.models.Brand_Model.Brand.get_or_none", new_callable=AsyncMock) as mock_get_brand:
        mock_get_brand.return_value = None
        
        with pytest.raises(HTTPException) as exc:
            await menu_service.get_menus_by_brand(brand_id)
            
        assert exc.value.status_code == 404
        assert "Brand not found" in exc.value.detail

# --- Test update_menu ---
@pytest.mark.asyncio
async def test_update_menu_success():
    menu_id = 1
    menu_update = MenuUpdate(name="New Name")
    
    mock_menu = MagicMock(spec=Menu)
    mock_menu.name = "Old Name"
    mock_menu.save = AsyncMock()
    
    # We mock get_menu_by_id internal call by mocking Menu.get_or_none chain
    mock_queryset = MagicMock()
    mock_queryset.prefetch_related = AsyncMock(return_value=mock_menu)
    
    with patch("app.models.Menu_Model.Menu.get_or_none") as mock_get:
        mock_get.return_value = mock_queryset
        
        result = await menu_service.update_menu(menu_id, menu_update)
        
        assert result == mock_menu
        assert mock_menu.name == "New Name"
        mock_menu.save.assert_called_once()

@pytest.mark.asyncio
async def test_update_menu_no_changes():
    menu_id = 1
    menu_update = MenuUpdate(name=None) # No changes
    
    mock_menu = MagicMock(spec=Menu)
    mock_menu.name = "Old Name"
    mock_menu.save = AsyncMock()
    
    mock_queryset = MagicMock()
    mock_queryset.prefetch_related = AsyncMock(return_value=mock_menu)
    
    with patch("app.models.Menu_Model.Menu.get_or_none") as mock_get:
        mock_get.return_value = mock_queryset
        
        result = await menu_service.update_menu(menu_id, menu_update)
        
        # Verify save NOT called
        mock_menu.save.assert_not_called()
        assert result == mock_menu

@pytest.mark.asyncio
async def test_update_menu_not_found():
    menu_id = 999
    menu_update = MenuUpdate(name="New")
    
    mock_queryset = MagicMock()
    mock_queryset.prefetch_related = AsyncMock(return_value=None)
    
    with patch("app.models.Menu_Model.Menu.get_or_none") as mock_get:
        mock_get.return_value = mock_queryset
        
        with pytest.raises(HTTPException) as exc:
            await menu_service.update_menu(menu_id, menu_update)
            
        assert exc.value.status_code == 404

# --- Test delete_menu ---
@pytest.mark.asyncio
async def test_delete_menu_success():
    menu_id = 1
    mock_menu = MagicMock(spec=Menu)
    mock_menu.delete = AsyncMock()
    
    with patch("app.models.Menu_Model.Menu.get_or_none", new_callable=AsyncMock) as mock_get:
        mock_get.return_value = mock_menu
        
        await menu_service.delete_menu(menu_id)
        
        mock_menu.delete.assert_called_once()

@pytest.mark.asyncio
async def test_delete_menu_not_found():
    menu_id = 999
    
    with patch("app.models.Menu_Model.Menu.get_or_none", new_callable=AsyncMock) as mock_get:
        mock_get.return_value = None
        
        with pytest.raises(HTTPException) as exc:
            await menu_service.delete_menu(menu_id)
            
        assert exc.value.status_code == 404
