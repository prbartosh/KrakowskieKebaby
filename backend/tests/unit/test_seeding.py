import pytest
from unittest.mock import AsyncMock, patch, MagicMock
from app.services import seeding
from app.models.Role_Model import Roles, Role
from app.models.User_Model import User
from app.models.Brand_Model import Brand
from app.models.Product_Model import Product
from app.models.Menu_Model import Menu
from app.models.Category_Model import Category
from app.models.MenuItem_Model import MenuItem
from app.models.KebabPoint_Model import KebabPoint
from app.models.Review_Model import Review

# --- Test seed_roles ---
@pytest.mark.asyncio
async def test_seed_roles_creation():
    with patch("app.models.Role_Model.Role.get_or_create", new_callable=AsyncMock) as mock_get_or_create:
        mock_get_or_create.return_value = (MagicMock(), True)
        
        await seeding.seed_roles()
        
        assert mock_get_or_create.call_count == len(Roles)

# --- Test _create_user ---
@pytest.mark.asyncio
async def test_create_user_new():
    username = "testuser"
    mock_user = MagicMock(spec=User)
    mock_user.username = username
    mock_user.id = 1
    
    with patch("app.api.endpoints.users.create_user", new_callable=AsyncMock) as mock_create_user:
        mock_create_user.return_value = mock_user
        
        result = await seeding._create_user(username)
        
        assert result == mock_user
        mock_create_user.assert_called_once()

@pytest.mark.asyncio
async def test_create_user_exists():
    username = "existing"
    mock_user = MagicMock(spec=User)
    mock_user.username = username
    mock_user.id = 1
    
    with patch("app.api.endpoints.users.create_user", new_callable=AsyncMock) as mock_create_user, \
         patch("app.models.User_Model.User.get_or_none", new_callable=AsyncMock) as mock_get_or_none:
        
        mock_create_user.side_effect = Exception("Exists")
        mock_get_or_none.return_value = mock_user
        
        result = await seeding._create_user(username)
        
        assert result == mock_user
        mock_get_or_none.assert_called_once_with(username=username)

# --- Test seed_products ---
@pytest.mark.asyncio
async def test_seed_products_success():
    brand = MagicMock(spec=Brand)
    brand.name = "TestBrand"
    
    products_data = [{"name": "P1", "description": "D1", "base_price": 10.0, "is_active": True}]
    
    with patch("builtins.open", new_callable=MagicMock) as mock_file, \
         patch("json.load") as mock_json_load, \
         patch("app.models.Product_Model.Product.get_or_create", new_callable=AsyncMock) as mock_get_or_create:
        
        mock_json_load.return_value = products_data
        mock_get_or_create.return_value = (MagicMock(name="P1"), True)
        
        # Mock file context manager
        mock_file.return_value.__enter__.return_value = MagicMock()
        
        result = await seeding.seed_products(brand)
        
        assert len(result) == 1
        mock_get_or_create.assert_called_once()
        call_kwargs = mock_get_or_create.call_args.kwargs
        assert call_kwargs['name'] == "P1"
        assert call_kwargs['brand'] == brand

# --- Test seed_brands ---
@pytest.mark.asyncio
async def test_seed_brands_success():
    owner_id = 123
    brands_data = [{"name": "Brand1", "description": "Desc"}]
    
    mock_brand_orm = MagicMock(spec=Brand)
    mock_brand_orm.name = "Brand1"
    
    with patch("builtins.open", new_callable=MagicMock) as mock_file, \
         patch("json.load") as mock_json_load, \
         patch("app.api.endpoints.admin_api.create_brand_for_user", new_callable=AsyncMock) as mock_create_brand, \
         patch("app.models.Brand_Model.Brand.get", new_callable=AsyncMock) as mock_get_brand, \
         patch("app.services.seeding.seed_products", new_callable=AsyncMock) as mock_seed_prod, \
         patch("app.services.seeding.seed_menu_full_structure", new_callable=AsyncMock) as mock_seed_menu:
        
        mock_json_load.return_value = brands_data
        mock_file.return_value.__enter__.return_value = MagicMock()
        
        mock_get_brand.return_value = mock_brand_orm
        mock_seed_prod.return_value = [MagicMock()] # Returned products
        
        await seeding.seed_brands(owner_id)
        
        mock_create_brand.assert_called_once()
        mock_get_brand.assert_called_once_with(name="Brand1")
        mock_seed_prod.assert_called_once_with(mock_brand_orm)
        mock_seed_menu.assert_called_once()

# --- Test seed_reviews ---
@pytest.mark.asyncio
async def test_seed_reviews_success():
    reviews_data = [{"general_stars": 5, "size_to_price_stars": 4, "description": "Good"}]
    
    mock_user = MagicMock(spec=User)
    mock_kp = MagicMock(spec=KebabPoint)
    mock_kp.id = 1
    mock_kp.name = "KP1"
    
    with patch("builtins.open", new_callable=MagicMock) as mock_file, \
         patch("json.load") as mock_json_load, \
         patch("app.models.User_Model.User.all", new_callable=AsyncMock) as mock_users_all, \
         patch("app.models.KebabPoint_Model.KebabPoint.all", new_callable=AsyncMock) as mock_kp_all, \
         patch("app.models.Review_Model.Review.create", new_callable=AsyncMock) as mock_create_review, \
         patch("app.services.seeding.update_kebab_rating", new_callable=AsyncMock) as mock_update_rating:
         
        mock_json_load.return_value = reviews_data
        mock_file.return_value.__enter__.return_value = MagicMock()
        
        mock_users_all.return_value = [mock_user]
        mock_kp_all.return_value = [mock_kp]
        
        # We need to control random to ensure loop runs and picks specific items
        # But for simple unit test, just ensuring it calls create and update is enough
        # if logic relies on lists being non-empty.
        
        await seeding.seed_reviews()
        
        assert mock_create_review.call_count >= 1
        mock_update_rating.assert_called()
