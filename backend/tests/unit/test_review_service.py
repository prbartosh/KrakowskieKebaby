import pytest
from unittest.mock import AsyncMock, patch, MagicMock
from app.services import review_service

@pytest.mark.asyncio
async def test_update_kebab_rating_calculation():
    """
    Tests the Bayesian Average calculation logic.
    Formula: (v * R + m * C) / (v + m)
    C = 4, m = 3
    Test case: 
    Current Avg (R) = 5.0
    Count (v) = 10
    
    Expected: (10 * 5.0 + 3 * 4) / (10 + 3) = (50 + 12) / 13 = 62 / 13 ≈ 4.769
    """
    k_point_id = 1
    
    # Mock KebabPoint object
    mock_k_point = MagicMock()
    mock_k_point.average_rating = 0.0
    mock_k_point.review_count = 0
    # The save method needs to be awaitable
    mock_k_point.save = AsyncMock()

    # Mock the chain: Review.filter().annotate().values()
    # Review.filter(...) -> returns QuerySet
    # .annotate(...) -> returns QuerySet
    # .values(...) -> returns list of dicts (awaitable)
    
    mock_stats_result = [{"avg_rating": 5.0, "count": 10}]

    with patch("app.services.k_point_service.get_k_point_obj_by_id", new_callable=AsyncMock) as mock_get_kp:
        mock_get_kp.return_value = mock_k_point
        
        # We need to mock the fluent interface of Tortoise ORM
        # This is tricky: Review.filter() returns an object that has .annotate(), which returns object having .values()
        with patch("app.services.review_service.Review.filter") as mock_filter:
            mock_annotate = MagicMock()
            mock_values = MagicMock()
            # The final call .values(...) is awaited in the service code: await ... .values(...)
            # So the return value of values() must be the data, but the call itself is awaited?
            # Looking at source: await Review.filter(...).annotate(...).values(...)
            # Tortoise QuerySets are awaitable.
            
            # Let's mock the final awaitable object
            async def return_stats():
                return mock_stats_result
            
            mock_values.values.return_value = return_stats()
            mock_annotate.annotate.return_value = mock_values
            mock_filter.return_value = mock_annotate
            
            # Since the structure is: await Review.filter().annotate().values()
            # The chain is: filter() -> obj1, obj1.annotate() -> obj2, obj2.values() -> awaitable
            
            mock_filter_obj = MagicMock()
            mock_annotate_obj = MagicMock()
            
            # Configure the chain
            mock_filter.return_value = mock_filter_obj
            mock_filter_obj.annotate.return_value = mock_annotate_obj
            mock_annotate_obj.values.return_value = mock_stats_result # Since we mock the awaitable result directly if possible, 
                                                                     # but usually 'await' acts on a coroutine.
            
            # Easier way to mock awaitable chain in Python 3.8+:
            # We mock the return value of values() to be a future or verify how the service awaits it.
            # Service: stats = await Review.filter(...).annotate(...).values(...)
            
            # Let's clean up the mock chain:
            mock_queryset = MagicMock()
            mock_filter.return_value = mock_queryset
            mock_queryset.annotate.return_value = mock_queryset
            
            # The .values() method returns an AwaitableQuery which when awaited returns the list
            mock_awaitable = AsyncMock()
            mock_awaitable.return_value = mock_stats_result
            # However, AsyncMock is a coroutine function. We need the *call* to return an awaitable.
            
            # Correct approach for mocking "await obj.method()"
            future = AsyncMock(return_value=mock_stats_result)
            mock_queryset.values.return_value = future() # return the coroutine object
            
            # Act
            await review_service.update_kebab_rating(k_point_id)
            
            # Assert
            expected_rating = (10 * 5.0 + 3 * 4) / (10 + 3) # 4.7692...
            
            assert mock_k_point.review_count == 10
            assert mock_k_point.average_rating == pytest.approx(expected_rating, 0.0001)
            mock_k_point.save.assert_awaited_once()

@pytest.mark.asyncio
async def test_update_kebab_rating_no_reviews():
    k_point_id = 1
    mock_k_point = MagicMock()
    mock_k_point.save = AsyncMock()
    
    mock_stats_result = [] # No reviews

    with patch("app.services.k_point_service.get_k_point_obj_by_id", new_callable=AsyncMock) as mock_get_kp:
        mock_get_kp.return_value = mock_k_point
        
        with patch("app.services.review_service.Review.filter") as mock_filter:
             mock_queryset = MagicMock()
             mock_filter.return_value = mock_queryset
             mock_queryset.annotate.return_value = mock_queryset
             
             future = AsyncMock(return_value=mock_stats_result)
             mock_queryset.values.return_value = future()

             # Act
             await review_service.update_kebab_rating(k_point_id)
             
             # Assert
             assert mock_k_point.average_rating == 0.0
             assert mock_k_point.review_count == 0
             mock_k_point.save.assert_awaited_once()
