from fastapi import Depends, APIRouter, HTTPException
from app.models.Brand_Model import Brand
from ..dependencies import oauth2_sheme

router = APIRouter(
    prefix='/brands',
    tags=['brands'],
    dependencies=[oauth2_sheme]
)

@router.post('/')
async def create_brand():
    pass

@router.get('/')
async def get_all_brands():
    pass

@router.get('/{brand_id}')
async def get_brand_by_id(brand_id: int):
    pass

@router.put('/{brand_id}')
async def update_brand(brand_id: int):
    pass

@router.delete('/{brand_id}')
async def delete_brand(brand_id: int):
    pass