from fastapi import HTTPException, status, UploadFile, File
from app.models import MenuItem, Category, Product
from app.schemas.menu_item_schema import MenuItemCreate
from app.services import file_service

async def create_menu_item(category_id: int, item_data: MenuItemCreate) -> MenuItem:
    # Fetch category with its menu and brand
    category = await Category.get_or_none(id=category_id).prefetch_related('menu__brand')
    if not category:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Category not found")
    
    # Fetch product with its brand
    product = await Product.get_or_none(id=item_data.product_id).prefetch_related('brand')
    if not product:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Product not found")

    # Validate that Product and Category belong to the same Brand
    # Category -> Menu -> Brand
    # Product -> Brand
    if category.menu.brand.id != product.brand.id:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST, 
            detail="Product and Category must belong to the same Brand"
        )

    # Determine price: use provided price or fallback to product's base_price
    final_price = item_data.price if item_data.price is not None else product.base_price

    menu_item = await MenuItem.create(
        category=category,
        product=product,
        price=final_price,
        is_available=item_data.is_available
    )
    
    return menu_item


async def get_menu_item_by_id(item_id: int) -> MenuItem:
    item = await MenuItem.get_or_none(id=item_id).prefetch_related('product', 'category')
    if not item:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Menu Item not found")
    return item

async def update_menu_item(item_id: int, item_data: MenuItemCreate) -> MenuItem:
    item = await get_menu_item_by_id(item_id)

    if item_data.price is not None:
        item.price = item_data.price

    item.is_available = item_data.is_available

    await item.save()
    return item

async def delete_menu_item(item_id: int):
    item = await get_menu_item_by_id(item_id)
    await item.delete()

async def upload_menu_item_image(item_id: int, file: UploadFile) -> str:
    item = await MenuItem.get_or_none(id=item_id).prefetch_related('product')
    if not item:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Menu Item not found")
    
    photo_url = await file_service.save_product_photo(file)

    if item.product.photo_url:
        await file_service.delete_file(item.product.photo_url)

    item.product.photo_url = photo_url
    await item.product.save()

    return photo_url