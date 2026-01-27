import pytest
from unittest.mock import AsyncMock, patch, MagicMock
from app.services import user_service
from app.models.User_Model import User

@pytest.mark.asyncio
async def test_authenticate_user_success():
    # Setup
    username = "testuser"
    password = "correct_password"
    hashed_password = "hashed_secret"
    
    mock_user = MagicMock(spec=User)
    mock_user.username = username
    mock_user.hashed_password = hashed_password

    # Mock User.get_or_none
    with patch("app.models.User_Model.User.get_or_none", new_callable=AsyncMock) as mock_get:
        mock_get.return_value = mock_user
        
        # Mock verify_password
        with patch("app.services.user_service.verify_password") as mock_verify:
            mock_verify.return_value = True
            
            # Act
            result = await user_service.authenticate_user(username, password)
            
            # Assert
            assert result == mock_user
            mock_get.assert_called_once_with(username=username)
            mock_verify.assert_called_once_with(password, hashed_password)

@pytest.mark.asyncio
async def test_authenticate_user_not_found():
    # Setup
    username = "non_existent"
    password = "any"
    
    with patch("app.models.User_Model.User.get_or_none", new_callable=AsyncMock) as mock_get:
        mock_get.return_value = None
        
        # Act
        result = await user_service.authenticate_user(username, password)
        
        # Assert
        assert result is None
        mock_get.assert_called_once_with(username=username)

@pytest.mark.asyncio
async def test_authenticate_user_wrong_password():
    # Setup
    username = "testuser"
    password = "wrong_password"
    
    mock_user = MagicMock(spec=User)
    mock_user.hashed_password = "hashed_real_password"
    
    with patch("app.models.User_Model.User.get_or_none", new_callable=AsyncMock) as mock_get:
        mock_get.return_value = mock_user
        
        with patch("app.services.user_service.verify_password") as mock_verify:
            mock_verify.return_value = False
            
            # Act
            result = await user_service.authenticate_user(username, password)
            
            # Assert
            assert result is None

@pytest.mark.asyncio
async def test_get_user_by_email_found():
    email = "test@example.com"
    mock_user = MagicMock(spec=User)
    mock_user.email = email
    
    with patch("app.models.User_Model.User.get_or_none", new_callable=AsyncMock) as mock_get:
        mock_get.return_value = mock_user
        
        result = await user_service.get_user_by_email(email)
        
        assert result == mock_user
        mock_get.assert_called_once_with(email=email)

@pytest.mark.asyncio
async def test_get_user_by_name_found():
    username = "testuser"
    mock_user = MagicMock(spec=User)
    
    with patch("app.models.User_Model.User.get_or_none", new_callable=AsyncMock) as mock_get, \
         patch("app.models.User_Model.User_Pydantic.from_tortoise_orm", new_callable=AsyncMock) as mock_pydantic:
        
        mock_get.return_value = mock_user
        mock_pydantic.return_value = MagicMock()
        
        result = await user_service.get_user_by_name(username)
        
        assert result is not None
        mock_get.assert_called_once_with(username=username)

@pytest.mark.asyncio
async def test_get_user_obj_by_name_found():
    username = "testuser"
    mock_user = MagicMock(spec=User)
    
    with patch("app.models.User_Model.User.get_or_none", new_callable=AsyncMock) as mock_get:
        mock_get.return_value = mock_user
        
        result = await user_service.get_user_obj_by_name(username)
        
        assert result == mock_user

@pytest.mark.asyncio
async def test_get_user_by_id_found():
    from uuid import uuid4
    user_id = uuid4()
    mock_user = MagicMock(spec=User)
    
    with patch("app.models.User_Model.User.get_or_none", new_callable=AsyncMock) as mock_get:
        mock_get.return_value = mock_user
        
        result = await user_service.get_user_by_id(user_id)
        
        assert result == mock_user

@pytest.mark.asyncio
async def test_get_user_favorite_k_points():
    mock_user = MagicMock(spec=User)
    mock_user.fetch_related = AsyncMock()
    mock_kp = MagicMock()
    mock_user.favourites = [mock_kp]
    
    result = await user_service.get_user_favorite_k_points(mock_user)
    
    assert len(result) == 1
    assert result[0] == mock_kp
    mock_user.fetch_related.assert_called_once_with('favourites')
