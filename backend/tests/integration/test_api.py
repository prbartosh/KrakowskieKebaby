import pytest

@pytest.mark.asyncio
async def test_read_root_docs(client):
    # Test that the application is running and serving documentation
    response = await client.get("/docs")
    assert response.status_code == 200

@pytest.mark.asyncio
async def test_get_brands_empty(client):
    # Test the public endpoint for getting brands
    # Since DB is empty (sqlite memory), it should return empty list
    response = await client.get("/brands/")
    assert response.status_code == 200
    assert response.json() == []
