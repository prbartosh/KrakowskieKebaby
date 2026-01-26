import pytest
from app.models.User_Model import User
from app.models.Role_Model import Role, Roles

@pytest.mark.asyncio
async def test_favorites_flow(client):
    # 1. Create Owner User
    owner_data = {
        "username": "owner_user",
        "email": "owner@example.com",
        "hashed_password": "Password123!" 
    }
    await client.post("/users/create", json=owner_data)
    
    owner_obj = await User.get(username="owner_user")
    owner_role = await Role.get(role=Roles.OWNER)
    owner_obj.role = owner_role
    await owner_obj.save()

    # Login Owner
    login_data = {"username": "owner_user", "password": "Password123!"}
    res = await client.post("/token", data=login_data)
    owner_token = res.json()["access_token"]
    owner_headers = {"Authorization": f"Bearer {owner_token}"}

    # 2. Create Regular User
    user_data = {
        "username": "regular_user",
        "email": "user@example.com",
        "hashed_password": "Password123!" 
    }
    await client.post("/users/create", json=user_data)
    
    # Login User
    login_data = {"username": "regular_user", "password": "Password123!"}
    res = await client.post("/token", data=login_data)
    user_token = res.json()["access_token"]
    user_headers = {"Authorization": f"Bearer {user_token}"}

    # 3. Owner creates Brand
    brand_data = {"name": "Test Brand", "description": "Desc"}
    res = await client.post("/brands/create", json=brand_data, headers=owner_headers)
    assert res.status_code == 200
    brand_id = res.json()["id"]

    # 4. Owner creates Kebab Point
    # Need to check KebabPointCreate schema for required fields
    # Typically: name, brand_id, address...
    kp_data = {
        "name": "Test Point",
        "brand_id": brand_id,
        "phone_number": "123456789",
        "opening_hours": "08:00-22:00",
        "address": {
            "city": "Test City",
            "street": "Test Street 1",
            "postal_code": "00-000",
            "latitude": 50.0,
            "longitude": 20.0
        }
    }
    res = await client.post("/kebab_points/create", json=kp_data, headers=owner_headers)
    assert res.status_code == 200
    kp_id = res.json()["id"]

    # 5. Regular User adds to favorites
    res = await client.post(f"/kebab_points/{kp_id}/favorite/add", headers=user_headers)
    assert res.status_code == 200, f"User add favorite failed: {res.text}"
    assert "added to favorites" in res.json()

    # 6. Owner adds to favorites (THE BUG REPRODUCTION)
    # This previously failed because "favorite" was interpreted as menu_id (int expected)
    res = await client.post(f"/kebab_points/{kp_id}/favorite/add", headers=owner_headers)
    assert res.status_code == 200, f"Owner add favorite failed: {res.text}"
    assert "added to favorites" in res.json()

    # 7. Remove favorites (verify remove endpoint works too)
    res = await client.delete(f"/kebab_points/{kp_id}/favorite/remove", headers=owner_headers)
    assert res.status_code == 200
    assert "removed from favorites" in res.json()
