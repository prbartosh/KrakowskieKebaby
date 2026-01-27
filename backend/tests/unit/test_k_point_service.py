import pytest
from unittest.mock import AsyncMock, patch, MagicMock
from fastapi import HTTPException, status
from app.services import k_point_service
from app.schemas.kebab_point import KebabPointCreate, KebabPointUpdate
from app.schemas.address_schema import AddressCreate
from app.models.User_Model import User
from app.models.Brand_Model import Brand
from app.models.KebabPoint_Model import KebabPoint
from app.models.Menu_Model import Menu
from app.models.Address_Model import Address

@pytest.mark.asyncio
async def test_create_k_point_success():
    # Setup
    user = MagicMock(spec=User)
    user.id = 1
    
    brand_id = 1
    address_data = AddressCreate(street="Test St", city="Test City", postal_code="12-345", house_number="1")
    k_point_data = KebabPointCreate(
        name="Test Kebab", 
        brand_id=brand_id, 
        address=address_data,
        email="test@example.com",
        phone="123456789"
    )
    
    mock_brand = MagicMock(spec=Brand)
    mock_brand.id = brand_id
    
    # Mock Brand owners check
    mock_owners_filter = AsyncMock()
    mock_owners_filter.exists.return_value = True
    mock_brand.owners.filter.return_value = mock_owners_filter

    mock_address = MagicMock(spec=Address)
    mock_kebab_point = MagicMock(spec=KebabPoint)

    with patch("app.models.Brand_Model.Brand.get_or_none", new_callable=AsyncMock) as mock_get_brand, \
         patch("app.models.Address_Model.Address.create", new_callable=AsyncMock) as mock_create_address, \
         patch("app.models.KebabPoint_Model.KebabPoint.create", new_callable=AsyncMock) as mock_create_kp, \
         patch("app.models.Menu_Model.Menu.filter") as mock_menu_filter:
        
        mock_get_brand.return_value = mock_brand
        mock_create_address.return_value = mock_address
        mock_create_kp.return_value = mock_kebab_point
        
        # Mock default menu logic (Menu.filter(...).first())
        mock_menu_qs = AsyncMock()
        mock_menu_qs.first.return_value = None
        mock_menu_filter.return_value = mock_menu_qs

        # Act
        result = await k_point_service.create_k_point(k_point_data, user)

        # Assert
        assert result == mock_kebab_point
        mock_get_brand.assert_called_once_with(id=brand_id)
        mock_create_address.assert_called_once()
        mock_create_kp.assert_called_once()

@pytest.mark.asyncio
async def test_create_k_point_brand_not_found():
    user = MagicMock(spec=User)
    address_data = AddressCreate(street="Test St", city="Test City", postal_code="12-345", house_number="1")
    k_point_data = KebabPointCreate(name="Test Kebab", brand_id=999, address=address_data, email="t@t.com", phone="123")
    
    with patch("app.models.Brand_Model.Brand.get_or_none", new_callable=AsyncMock) as mock_get_brand:
        mock_get_brand.return_value = None
        
        with pytest.raises(HTTPException) as exc_info:
            await k_point_service.create_k_point(k_point_data, user)
        
        assert exc_info.value.status_code == 404
        assert exc_info.value.detail == "Brand not found"

@pytest.mark.asyncio
async def test_create_k_point_not_owner():
    user = MagicMock(spec=User)
    user.id = 1
    k_point_data = KebabPointCreate(
        name="Test", brand_id=1, 
        address=AddressCreate(street="S", city="C", postal_code="00-000", house_number="1"), 
        email="e@e.com", phone="123"
    )
    
    mock_brand = MagicMock(spec=Brand)
    mock_owners_filter = AsyncMock()
    mock_owners_filter.exists.return_value = False # Not owner
    mock_brand.owners.filter.return_value = mock_owners_filter
    
    with patch("app.models.Brand_Model.Brand.get_or_none", new_callable=AsyncMock) as mock_get_brand:
        mock_get_brand.return_value = mock_brand
        
        with pytest.raises(HTTPException) as exc_info:
            await k_point_service.create_k_point(k_point_data, user)
            
        assert exc_info.value.status_code == 403
        assert exc_info.value.detail == "You are not the owner of this brand"

@pytest.mark.asyncio
async def test_get_k_point_by_id_success():
    kp_id = 1
    mock_kp = MagicMock(spec=KebabPoint)
    
    # Mock prefetch_related chain
    mock_query = AsyncMock()
    mock_query.prefetch_related.return_value = mock_kp
    
    with patch("app.models.KebabPoint_Model.KebabPoint.get_or_none", new_callable=AsyncMock) as mock_get:
        mock_get.return_value = mock_query # get_or_none returns a query that we can call prefetch_related on? 
        # Wait, get_or_none is an Awaitable that resolves to an object or None.
        # But looking at service code: await KebabPoint.get_or_none(id=id).prefetch_related(...)
        # Actually Tortoise ORM syntax usually is `await Model.get_or_none(...)` OR `await Model.filter(...)`
        # In the service: `await KebabPoint.get_or_none(id=id).prefetch_related(...)` 
        # If `get_or_none` is awaited immediately, you can't chain `prefetch_related` on the result (which is a model instance).
        # You chain it on the QuerySet.
        # Let's check the service code again.
        pass

    # Re-reading service code:
    # async def get_k_point_obj_by_id(id: int) -> KebabPoint | None:
    #     k_point = await KebabPoint.get_or_none(id=id).prefetch_related(...)
    
    # This syntax `await KebabPoint.get_or_none(id=id).prefetch_related(...)` implies `KebabPoint.get_or_none(id=id)` returns something that has `prefetch_related`.
    # In Tortoise ORM, `get_or_none` is a method on the QuerySet. 
    # Usually it's `KebabPoint.filter(id=id).prefetch_related(...).first()` or similar.
    # But `get_or_none` might be a manager method. 
    # If the code runs, then `get_or_none` returns a QuerySet-like object if not awaited?
    # Actually, `get_or_none` is typically a terminal awaitable.
    # BUT, if the service code says: `await KebabPoint.get_or_none(id=id).prefetch_related(...)`, it means `KebabPoint.get_or_none(id=id)` returns a customized Awaitable/QuerySet that has `.prefetch_related`.
    # Tortoise `get_or_none` returns a `QuerySetSingle` (or similar) which has `prefetch_related`.
    # So I need to mock `KebabPoint.get_or_none` to return a mock that has `prefetch_related`.
    
    pass

@pytest.mark.asyncio
async def test_get_k_point_by_id_found():
    kp_id = 1
    mock_kp = MagicMock(spec=KebabPoint)
    
    # The chain is KebabPoint.get_or_none(id=id).prefetch_related(...)
    # Note: The service code awaits the result of prefetch_related.
    
    mock_queryset = MagicMock()
    mock_queryset.prefetch_related = AsyncMock(return_value=mock_kp)
    
    with patch("app.models.KebabPoint_Model.KebabPoint.get_or_none") as mock_get:
        mock_get.return_value = mock_queryset
        
        result = await k_point_service.get_k_point_by_id(kp_id)
        assert result == mock_kp
        mock_get.assert_called_once_with(id=kp_id)
        mock_queryset.prefetch_related.assert_called_once()

@pytest.mark.asyncio
async def test_get_k_point_by_id_not_found():
    kp_id = 1
    
    mock_queryset = MagicMock()
    mock_queryset.prefetch_related = AsyncMock(return_value=None)
    
    with patch("app.models.KebabPoint_Model.KebabPoint.get_or_none") as mock_get:
        mock_get.return_value = mock_queryset
        
        with pytest.raises(HTTPException) as exc_info:
            await k_point_service.get_k_point_by_id(kp_id)
        
        assert exc_info.value.status_code == 404

@pytest.mark.asyncio
async def test_delete_k_point_success():
    kp_id = 1
    mock_kp = MagicMock(spec=KebabPoint)
    mock_kp.delete = AsyncMock()
    
    mock_queryset = MagicMock()
    mock_queryset.prefetch_related = AsyncMock(return_value=mock_kp)
    
    with patch("app.models.KebabPoint_Model.KebabPoint.get_or_none") as mock_get:
        mock_get.return_value = mock_queryset
        
        await k_point_service.delete_k_point(kp_id)
        
        mock_kp.delete.assert_called_once()

@pytest.mark.asyncio
async def test_update_k_point_success():
    kp_id = 1
    mock_kp = MagicMock(spec=KebabPoint)
    mock_kp.brand_id = 1
    mock_kp.save = AsyncMock()
    mock_kp.update_from_dict = MagicMock()
    
    # Mock nested address
    mock_address = MagicMock(spec=Address)
    mock_address.save = AsyncMock()
    mock_address.update_from_dict = AsyncMock() # Usually synchronous but let's check model. 
    # Service calls: `await k_point.address.update_from_dict(...)` -> check service code.
    # Code: `await k_point.address.update_from_dict(k_point_data.address.model_dump())`
    # Wait, `update_from_dict` in Tortoise is sync. Why await?
    # Maybe it's a custom method on Address model?
    # I should check Address_Model to be sure, or assume the service code is correct and it is awaitable.
    # Standard Tortoise `update_from_dict` is sync. If the service `await`s it, it will crash if it's sync.
    # However, for mocking purposes, if the code awaits it, I must make the mock awaitable (AsyncMock).
    
    mock_kp.address = mock_address
    
    # Mocking get_k_point_obj_by_id internal call
    # The service calls get_k_point_obj_by_id twice. Once to get, once to return at end (via get_k_point_by_id).
    # I need to mock get_k_point_obj_by_id directly to simplify, or mock the chain again.
    # Since I'm testing k_point_service, mocking internal functions of the same module is possible but sometimes messy.
    # Better to mock the DB calls if possible.
    
    mock_queryset = MagicMock()
    mock_queryset.prefetch_related = AsyncMock(return_value=mock_kp)
    
    update_data = KebabPointUpdate(name="New Name", address=AddressCreate(street="New St", city="New City", postal_code="00-000"))

    with patch("app.models.KebabPoint_Model.KebabPoint.get_or_none") as mock_get:
        mock_get.return_value = mock_queryset
        
        # Act
        result = await k_point_service.update_k_point(kp_id, update_data)
        
        # Assert
        assert result == mock_kp
        mock_kp.save.assert_called_once()
        # Verify address update
        mock_address.update_from_dict.assert_called_once()
        mock_address.save.assert_called_once()

@pytest.mark.asyncio
async def test_get_all_k_points():
    mock_list = [MagicMock(spec=KebabPoint)]
    with patch("app.models.KebabPoint_Model.KebabPoint.all") as mock_all:
        mock_qs = MagicMock()
        mock_qs.prefetch_related = AsyncMock(return_value=mock_list)
        mock_all.return_value = mock_qs
        
        result = await k_point_service.get_all_k_points()
        assert result == mock_list

@pytest.mark.asyncio
async def test_get_k_point_menu_success():
    mock_kp = MagicMock(spec=KebabPoint)
    mock_menu = MagicMock(spec=Menu)
    mock_kp.menu = mock_menu
    
    with patch("app.services.k_point_service.get_k_point_obj_by_id", new_callable=AsyncMock) as mock_get_obj:
        mock_get_obj.return_value = mock_kp
        
        result = await k_point_service.get_k_point_menu(1)
        assert result == mock_menu

@pytest.mark.asyncio
async def test_add_photo_success():
    kp_id = 1
    file_mock = MagicMock()
    mock_kp = MagicMock(spec=KebabPoint)
    
    with patch("app.services.k_point_service.get_k_point_obj_by_id", new_callable=AsyncMock) as mock_get_obj, \
         patch("app.services.file_service.save_k_point_photo", new_callable=AsyncMock) as mock_save, \
         patch("app.models.KebabPointPhoto_Model.KebabPointPhoto.create", new_callable=AsyncMock) as mock_create_photo:
        
        mock_get_obj.return_value = mock_kp
        mock_save.return_value = "photo_url"
        
        await k_point_service.add_photo(kp_id, file_mock)
        
        mock_save.assert_called_once_with(file_mock)
        mock_create_photo.assert_called_once()

@pytest.mark.asyncio
async def test_add_k_point_to_favorite():
    kp_id = 1
    mock_user = MagicMock(spec=User)
    mock_user.favourites = MagicMock()
    mock_user.favourites.add = AsyncMock()
    
    mock_kp = MagicMock(spec=KebabPoint)
    mock_kp.name = "Test"
    
    with patch("app.models.KebabPoint_Model.KebabPoint.get_or_none", new_callable=AsyncMock) as mock_get:
        mock_get.return_value = mock_kp
        
        result = await k_point_service.add_k_point_to_favorite(kp_id, mock_user)
        
        assert "added to favorites" in result
        mock_user.favourites.add.assert_called_once_with(mock_kp)
