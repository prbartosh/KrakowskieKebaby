from fastapi import HTTPException, status
from app.models import MenuItem, Category, Product
from app.schemas.menu_item_schema import MenuItemCreate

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
