# endpoints for admin panel
from fastapi import APIRouter, Depends, HTTPException, status
from app.api.dependencies import oauth2_scheme, is_user_admin
from app.services.user_service import get_user_by_id
from uuid import UUID
from app.models.Role_Model import Role, Roles
from app.models.User_Model import User
from app.schemas.brand import BrandCreate, BrandResponse
from app.services import brand_service


router = APIRouter(
    prefix='/admin',
    tags=['admin'],
    dependencies=[Depends(oauth2_scheme), Depends(is_user_admin)]
)


@router.delete('/delete-user/{user_id}')
async def delete_user(user_id: UUID):
    # find the user in the database
    user = await User.get_or_none(id=user_id)
    if not user:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="User not found")
    
    await user.delete()

    return {"message": f"User id={user_id} successfully deleted."}

# endpoint do nadawania/edytowania uprawnień usera
@router.patch('/grant-owner/{user_id}')
async def grant_owner_privileges(user_id: UUID):
    user_to_modify = await User.get_or_none(id=user_id)
    if not user_to_modify:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="User not found")

    owner_role, _ = await Role.get_or_create(role=Roles.OWNER)
    user_to_modify.role = owner_role
    await user_to_modify.save()

    return {"message": f"User {user_to_modify.username} has been granted owner privileges."}

@router.patch('/grant-admin/{user_id}')
async def grant_admin_privileges(user_id: UUID):
    user_to_modify = await get_user_by_id(user_id)
    if not user_to_modify:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="User not found")

    admin_role, _ = await Role.get_or_create(role=Roles.ADMIN)
    user_to_modify.role = admin_role
    await user_to_modify.save()

    return {"message": f"User {user_to_modify.username} has been granted admin privileges."}

@router.post('/create-brand/{user_id}', response_model=BrandResponse)
async def create_brand_for_user(
    user_id: UUID,
    brand_data: BrandCreate
):
    user = await get_user_by_id(user_id)
    if not user:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="User not found")
    
    await user.fetch_related('role')
    if not user.role or user.role.role != Roles.OWNER:
         raise HTTPException(status_code=400, detail="User is not OWNER")

    return await brand_service.create_brand(brand_data, user)