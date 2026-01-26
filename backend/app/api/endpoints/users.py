from typing import List, Optional
from typing_extensions import Annotated
from fastapi import APIRouter, Depends, HTTPException, status # Added HTTPException, status
from fastapi import UploadFile, File
from app.models.User_Model import User, User_Pydantic, UserIn_Pydantic, UserPublic_Pydantic
from app.models.Role_Model import Role, Roles
from app.models.Review_Model import Review
from app.api.dependencies import get_current_user_obj, get_current_user, oauth2_scheme, get_users_brands
from app.api.dependencies import get_current_user_role
from app.core.security import get_password_hash
from app.core.validators import validate_email, validate_password, get_password_validation_errors
from app.services.user_service import get_user_by_name, get_user_by_id, get_user_by_email
from app.services import user_service
from app.services import file_service
from app.schemas.kebab_point import KebabPointResponse
from uuid import UUID

router = APIRouter(
    prefix='/users',
    tags=['users']
)

# it's /users/create
@router.post('/create', response_model=User_Pydantic)
async def create_user(user: UserIn_Pydantic):
    try:
        if await get_user_by_name(user.username): # Check for duplicate username
            raise HTTPException(
                status_code=status.HTTP_409_CONFLICT,
                detail="Nazwa użytkownika już jest zarejestrowana"
            )
        
        if not validate_email(user.email):
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="Podany email nie jest poprawny. Musi zawierać @ i domenę (np. user@example.com)"
            )
        
        if await get_user_by_email(user.email): # Check for duplicate email
            raise HTTPException(
                status_code=status.HTTP_409_CONFLICT,
                detail="Ten email jest już zarejestrowany. Użyj innego adresu email lub zaloguj się do istniejącego konta."
            )
        
        password_errors = get_password_validation_errors(user.hashed_password)
        if password_errors:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail=f"Hasło nie spełnia wymagań: {', '.join(password_errors)}"
            )

        user_role = await Role.get_or_none(role=Roles.USER)
        if not user_role:
            raise HTTPException(
                status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
                detail="Rola użytkownika nie znaleziona w systemie"
            )

        user_obj = User(
            username=user.username, 
            hashed_password=get_password_hash(user.hashed_password),
            email=user.email,
            role=user_role
            )

        await user_obj.save()
        return await User_Pydantic.from_tortoise_orm(user_obj)
    except HTTPException:
        # Re-raise HTTPException as is (our custom errors)
        raise
    except Exception as e:
        # Catch any other exception and return 500 with details
        print(f"Error creating user: {str(e)}")
        import traceback
        traceback.print_exc()
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail=f"Błąd przy tworzeniu konta: {str(e)}"
        )

@router.get('/me')
async def get_current_user(current_user: Annotated[User_Pydantic, Depends(get_current_user)]):
    return current_user


@router.get('/{user_id}', response_model=UserPublic_Pydantic, dependencies=[Depends(oauth2_scheme)])
async def get_public_profile(user_id: UUID):
    user =  await get_user_by_id(user_id)
    if not user:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="User not found")
    
    return user

@router.get('/me/role')
async def get_my_role(curr_user_role: Annotated[Role, Depends(get_current_user_role)]):
    if not curr_user_role or not curr_user_role.role:
        raise HTTPException(status_code=status.HTTP_500_INTERNAL_SERVER_ERROR, detail="could not check user's role")
    return {curr_user_role.role.name: curr_user_role.role}

@router.patch("/me/avatar/upload", response_model=str, dependencies=[Depends(oauth2_scheme)])
async def upload_avatar(
    file: UploadFile,
    current_user: Annotated[User_Pydantic, Depends(get_current_user_obj)]
):
    new_avatar_url = await file_service.save_avatar(file)
    
    if current_user.avatar_URL:
        await file_service.delete_file(current_user.avatar_URL)

    current_user.avatar_URL = new_avatar_url
    await current_user.save()

    return new_avatar_url

@router.delete("/me/delete", response_model=dict, dependencies=[Depends(oauth2_scheme)])
async def delete_self_user(user_obj: Annotated[User_Pydantic, Depends(get_current_user_obj)]):
    if not user_obj:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="User not found")
    await user_obj.delete()
    # TODO: wylogowanie użytkownika - może zrobić na to endpoint (np. likwidowanie tokenu)
    return {"message": f"Account has been successfully deleted."}
    

@router.delete("/me/avatar/delete",response_model=str, dependencies=[Depends(oauth2_scheme)])
async def delete_avatar(current_user: Annotated[User_Pydantic, Depends(get_current_user_obj)]):
    if current_user.avatar_URL:
        await file_service.delete_file(current_user.avatar_URL)
        current_user.avatar_URL = None
        await current_user.save()
        return f"Deleted {current_user.username} profile picture"
    return "no profile picture"

@router.get('/me/get-brands')
async def read_users_brands(brands: Annotated[list, Depends(get_users_brands)]):
    if not brands:
        return None
    return brands

@router.get('/me/favorites')
async def get_user_favorite_k_points(user: Annotated[User, Depends(get_current_user_obj)]):
    return await user_service.get_user_favorite_k_points(user)

@router.get('/me/reviews-count')
async def get_user_reviews_count(user: Annotated[User, Depends(get_current_user_obj)]):
    """Get the number of reviews created by the current user"""
    count = await Review.filter(author_id=user.id).count()
    return {"count": count}
    






