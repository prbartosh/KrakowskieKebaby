import pytest
from app.models.User_Model import User
from app.models.Role_Model import Role, Roles
from app.models.Brand_Model import Brand

@pytest.mark.asyncio
async def test_kebab_and_review_flow(client):
    # --- STEP 1: PREPARE OWNER ---
    # Register Owner
    owner_data = {"username": "owner_kebab", "email": "owner@kebab.com", "hashed_password": "StrongPassword123!"}
    await client.post("/users/create", json=owner_data)
    
    # Upgrade to OWNER
    owner_obj = await User.get(username="owner_kebab")
    owner_obj.role = await Role.get(role=Roles.OWNER)
    await owner_obj.save()

    # Login Owner
    login_res = await client.post("/token", data={"username": "owner_kebab", "password": "StrongPassword123!"})
    owner_token = login_res.json()["access_token"]
    owner_headers = {"Authorization": f"Bearer {owner_token}"}

    # --- STEP 2: CREATE BRAND ---
    brand_res = await client.post("/brands/create", json={"name": "Super Kebab", "description": "Desc"}, headers=owner_headers)
    assert brand_res.status_code == 200
    brand_id = brand_res.json()["id"]

    # --- STEP 3: CREATE KEBAB POINT ---
    kpoint_data = {
        "name": "Super Kebab - Rynek",
        "brand_id": brand_id,
        "address": {
            "city": "Krakow",
            "street": "Rynek Glowny 1",
            "postal_code": "30-001"
        },
        "opening_hours": {"Mon": "10-22"}
    }
    
    kpoint_res = await client.post("/kebab_points/", json=kpoint_data, headers=owner_headers)
    assert kpoint_res.status_code == 200
    kpoint_data = kpoint_res.json()
    kpoint_id = kpoint_data["id"]
    assert kpoint_data["name"] == "Super Kebab - Rynek"
    assert kpoint_data["address"]["city"] == "Krakow"

    # --- STEP 4: PREPARE NORMAL USER (REVIEWER) ---
    user_data = {"username": "kebab_eater", "email": "eater@kebab.com", "hashed_password": "StrongPassword123!"}
    await client.post("/users/create", json=user_data)
    
    # Login User
    login_res = await client.post("/token", data={"username": "kebab_eater", "password": "StrongPassword123!"})
    user_token = login_res.json()["access_token"]
    user_headers = {"Authorization": f"Bearer {user_token}"}

    # --- STEP 5: ADD REVIEW ---
    review_data = {
        "general_stars": 5,
        "size_to_price_stars": 4,
        "description": "Najlepszy kebab w miescie!"
    }
    
    # URL path parameter is k_point_id, not in json
    review_res = await client.post(f"/reviews/{kpoint_id}/add", json=review_data, headers=user_headers)
    assert review_res.status_code == 200
    review_json = review_res.json()
    assert review_json["general_stars"] == 5
    assert review_json["kebab_point_id"] == kpoint_id

    # --- STEP 6: VERIFY REVIEW VISIBILITY ---
    # Ideally, we should check if the review appears in the kebab point details or reviews list
    # But for now, verifying successful creation is a huge step forward.
