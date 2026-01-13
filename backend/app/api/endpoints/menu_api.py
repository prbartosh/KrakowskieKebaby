from fastapi import APIRouter, Depends
from dependencies import is_user_user, is_user_owner, is_user_admin
from app.services import menu_service

router = APIRouter(
    prefix='menu',
    tags=['menu'],
    dependencies=[Depends()]
)

