import pytest
from app.models.User_Model import User
from app.models.Role_Model import Role, Roles

@pytest.mark.asyncio
async def test_full_user_flow(client):
    # 1. Rejestracja użytkownika
    user_data = {
        "username": "flow_user",
        "email": "flow@example.com",
        "hashed_password": "StrongPassword123!" 
    }
    
    response = await client.post("/users/create", json=user_data)
    assert response.status_code == 200, response.text
    created_user = response.json()
    assert created_user["username"] == user_data["username"]

    # 2. Upgrade roli użytkownika na OWNER (wymagane do tworzenia brandu)
    # Musimy to zrobić bezpośrednio w bazie, bo normalnie robi to Admin
    user_obj = await User.get(username="flow_user")
    owner_role = await Role.get(role=Roles.OWNER)
    user_obj.role = owner_role
    await user_obj.save()

    # 3. Logowanie (pobranie tokena)
    login_data = {
        "username": "flow_user",
        "password": "StrongPassword123!"
    }
    # Endpoint /token oczekuje Form Data, nie JSON
    response = await client.post("/token", data=login_data)
    assert response.status_code == 200, response.text
    token_data = response.json()
    assert "access_token" in token_data
    access_token = token_data["access_token"]

    # 4. Tworzenie Brandu (z tokenem)
    brand_data = {
        "name": "Flow Kebab",
        "description": "Najlepszy kebab w teście"
    }
    headers = {"Authorization": f"Bearer {access_token}"}
    
    response = await client.post("/brands/create", json=brand_data, headers=headers)
    assert response.status_code == 200, response.text
    
    created_brand = response.json()
    assert created_brand["name"] == "Flow Kebab"
    assert created_brand["id"] is not None

    # 5. Weryfikacja (opcjonalna) - czy brand faktycznie jest w bazie
    # i czy przypisany jest do usera
    from app.models.Brand_Model import Brand
    brand_db = await Brand.get(id=created_brand["id"]).prefetch_related("owners")
    assert brand_db.name == "Flow Kebab"
    assert user_obj in brand_db.owners
