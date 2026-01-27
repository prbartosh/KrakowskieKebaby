import pytest
from unittest.mock import AsyncMock, patch, MagicMock
from fastapi import HTTPException
from app.api import dependencies
from app.models.User_Model import User
from app.models.Role_Model import Role, Roles
from app.core import security

# --- Test get_current_user_obj ---
@pytest.mark.asyncio
async def test_get_current_user_obj_success():
    token = "valid_token"
    token_data = MagicMock()
    token_data.username = "testuser"
    
    mock_user = MagicMock(spec=User)
    
    with patch("app.core.security.decode_access_token") as mock_decode, \
         patch("app.services.user_service.get_user_obj_by_name", new_callable=AsyncMock) as mock_get_user:
        
        mock_decode.return_value = token_data
        mock_get_user.return_value = mock_user
        
        result = await dependencies.get_current_user_obj(token)
        
        assert result == mock_user
        mock_decode.assert_called_once_with(token)
        mock_get_user.assert_called_once_with(username="testuser")

@pytest.mark.asyncio
async def test_get_current_user_obj_invalid_token():
    token = "invalid"
    with patch("app.core.security.decode_access_token") as mock_decode:
        mock_decode.return_value = None
        
        with pytest.raises(HTTPException) as exc:
            await dependencies.get_current_user_obj(token)
        
        assert exc.value.status_code == 401

# --- Test check_user_owns_brand ---
@pytest.mark.asyncio
async def test_check_user_owns_brand_success():
    brand_id = 1
    mock_user = MagicMock(spec=User)
    
    # Mock user.brands.filter(id=brand_id).exists()
    mock_filter = MagicMock()
    mock_filter.exists = AsyncMock(return_value=True)
    
    mock_user.brands = MagicMock()
    mock_user.brands.filter.return_value = mock_filter
    
    result = await dependencies.check_user_owns_brand(brand_id, mock_user)
    
    assert result == brand_id

@pytest.mark.asyncio
async def test_check_user_owns_brand_fail():
    brand_id = 1
    mock_user = MagicMock(spec=User)
    
    mock_filter = MagicMock()
    mock_filter.exists = AsyncMock(return_value=False)
    
    mock_user.brands = MagicMock()
    mock_user.brands.filter.return_value = mock_filter
    
    with pytest.raises(HTTPException) as exc:
        await dependencies.check_user_owns_brand(brand_id, mock_user)
    
    assert exc.value.status_code == 403

# --- Test RoleChecker ---
@pytest.mark.asyncio
async def test_role_checker_success():
    checker = dependencies.RoleChecker([Roles.ADMIN])
    
    mock_role = MagicMock(spec=Role)
    mock_role.role = Roles.ADMIN
    
    result = checker(mock_role)
    assert result is True

@pytest.mark.asyncio
async def test_role_checker_fail():
    checker = dependencies.RoleChecker([Roles.ADMIN])
    
    mock_role = MagicMock(spec=Role)
    mock_role.role = Roles.USER
    
    with pytest.raises(HTTPException) as exc:
        checker(mock_role)
    
    assert exc.value.status_code == 403

@pytest.mark.asyncio
async def test_role_checker_no_role():
    checker = dependencies.RoleChecker([Roles.ADMIN])
    
    with pytest.raises(HTTPException) as exc:
        checker(None)
    
    assert exc.value.status_code == 403
