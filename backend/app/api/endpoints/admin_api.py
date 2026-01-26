# endpoints for admin panel
from typing import Annotated, Optional, List
from fastapi import APIRouter, Depends, HTTPException, status
from pydantic import BaseModel
from app.api.dependencies import oauth2_scheme, is_user_admin
from app.services.user_service import get_user_by_id
from uuid import UUID
from app.models.Role_Model import Role, Roles
from app.models.User_Model import User
from app.models import KebabPoint, Brand, Address
from app.schemas.brand import BrandCreate, BrandResponse
from app.schemas.kebab_point import KebabPointResponse, KebabPointCreate
from app.services import brand_service


router = APIRouter(
    prefix='/admin',
    tags=['admin'],
    dependencies=[Depends(oauth2_scheme), Depends(is_user_admin)]
)


# Response model for user list
class UserAdminResponse(BaseModel):
    id: UUID
    username: str
    email: str
    role_name: str
    avatar_URL: Optional[str] = None

    class Config:
        from_attributes = True


@router.get('/users', response_model=List[UserAdminResponse])
async def get_all_users():
    """Get all users with their roles (admin only)"""
    users = await User.all().prefetch_related('role')
    result = []
    for user in users:
        role_name = Roles(user.role.role).name if user.role else 'USER'
        result.append(UserAdminResponse(
            id=user.id,
            username=user.username,
            email=user.email,
            role_name=role_name,
            avatar_URL=user.avatar_URL
        ))
    return result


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


@router.patch('/set-role/{user_id}/{role_name}')
async def set_user_role(user_id: UUID, role_name: str):
    """Set user role to any valid role (USER, OWNER, ADMIN)"""
    # Validate role name
    role_name_upper = role_name.upper()
    try:
        target_role = Roles[role_name_upper]
    except KeyError:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=f"Invalid role: {role_name}. Valid roles are: USER, OWNER, ADMIN"
        )
    
    user_to_modify = await User.get_or_none(id=user_id)
    if not user_to_modify:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="User not found")

    new_role, _ = await Role.get_or_create(role=target_role)
    user_to_modify.role = new_role
    await user_to_modify.save()

    return {"message": f"User {user_to_modify.username} role changed to {role_name_upper}."}


@router.post('/create-brand/{user_id}', response_model=BrandResponse)
async def create_brand_for_user(
    user_id: UUID,
    brand_data: BrandCreate
) -> Optional[Brand]:
    user = await get_user_by_id(user_id)
    if not user:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="User not found")
    
    await user.fetch_related('role')
    if not user.role or user.role.role != Roles.OWNER:
         raise HTTPException(status_code=400, detail="User is not OWNER")

    return await brand_service.create_brand(brand_data, user)

# KebabPointCreate przyjmuje w środku brand_id dlatego nie trzeba go podawać w API
@router.post('/create-k-point/{brand_id}', response_model=KebabPointResponse)
async def create_k_point(
    k_point_data: Annotated[KebabPointCreate, ()]) -> Optional[KebabPoint]:
    brand = await Brand.get_or_none(id=k_point_data.brand_id).prefetch_related("kebab_points")
    if not brand:
        raise HTTPException(status_code=404, detail="Brand not found")

    if await KebabPoint.filter(name=k_point_data.name).exists():
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail=f"Kebab Point {k_point_data.name} already exists")
    
    new_address = await Address.create(**k_point_data.address.model_dump())
    new_k_point_data = k_point_data.model_dump(exclude={"address"})
    new_k_point = await KebabPoint.create(
        **new_k_point_data,
        address=new_address
    )
    return new_k_point