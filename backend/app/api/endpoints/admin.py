# endpoints for admin panel
from fastapi import APIRouter, Depends, HTTPException, status
from app.api.dependencies import get_current_user, oauth2_scheme, get_user_by_id, get_current_user_role
from uuid import UUID
from app.models.Role_Model import Role, Roles
from app.models.User_Model import User, User_Pydantic


router = APIRouter(
    prefix='/admin',
    tags=['admin'],
    dependencies=[Depends(oauth2_scheme)]
)


@router.delete('/delete-user/{user_id}')
async def delete_user(user_id: UUID, current_user_pydantic: User_Pydantic = Depends(get_current_user)):
    # check if current user is admin
    current_user = await User.get_or_none(id=current_user_pydantic.id).prefetch_related('role')
    if not current_user.role or current_user.role.role not in [Roles.ADMIN]:
        raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail="Not enough permissions")
    
    # current_user_role = await get_current_user_role()
    # if not current_user_role or current_user_role.role not in [Roles.ADMIN]:
    #     raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail="Not enough permissions")

    # find the user in the database
    user = await User.get_or_none(id=user_id)
    if not user:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="User not found")
    
    await user.delete()

    return {"message": f"User id={user_id} successfully deleted."}

# endpoint do nadawania/edytowania uprawnień usera
@router.patch('/grant-owner/{user_id}')
async def grant_owner_privileges(user_id: UUID, current_user_pydantic: User_Pydantic = Depends(get_current_user)):
    # check if current user is admin
    current_user = await User.get_or_none(id=current_user_pydantic.id).prefetch_related('role')
    if not current_user.role or current_user.role.role not in [Roles.ADMIN]:
        raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail="Not enough permissions")

    user_to_modify = await User.get_or_none(id=user_id)
    if not user_to_modify:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="User not found")

    owner_role, _ = await Role.get_or_create(role=Roles.OWNER)
    user_to_modify.role = owner_role
    await user_to_modify.save()

    return {"message": f"User {user_to_modify.username} has been granted owner privileges."}

@router.patch('/grant-admin/{user_id}')
async def grant_admin_privileges(user_id: UUID, current_user_pydantic: User_Pydantic = Depends(get_current_user)):
    # check if current user is admin
    current_user = await User.get_or_none(id=current_user_pydantic.id).prefetch_related('role')
    if not current_user.role or current_user.role.role not in [Roles.ADMIN]:
        raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail="Not enough permissions")

    user_to_modify = await get_user_by_id(user_id)
    if not user_to_modify:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="User not found")

    admin_role, _ = await Role.get_or_create(role=Roles.ADMIN)
    user_to_modify.role = admin_role
    await user_to_modify.save()

    return {"message": f"User {user_to_modify.username} has been granted admin privileges."}
