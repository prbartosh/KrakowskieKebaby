import json
import logging
from typing import Dict, Any, Optional, Union, List

from app.models.Role_Model import Role, Roles
from app.models.User_Model import User, UserIn_Pydantic
from app.models.KebabPointPhoto_Model import KebabPointPhoto
from app.models.Brand_Model import Brand
from app.models.Product_Model import Product
from app.models.Menu_Model import Menu
from app.models.Category_Model import Category
from app.models.MenuItem_Model import MenuItem
from app.models.Tag_Model import Tag
from app.models.KebabPoint_Model import KebabPoint

from app.schemas.brand import BrandCreate
from app.schemas.kebab_point import KebabPointCreate
from app.api.endpoints import users, secret, admin_api
from app.models.Review_Model import Review
from app.services.review_service import update_kebab_rating
import random

# Configure logger
logger = logging.getLogger(__name__)

async def seed_roles() -> None:
    """Seeds the database with initial roles."""
    print("Seeding initial data: Roles")
    for role_name in Roles:
        # role_name is an enum member, role_name.value is the stored string
        _, created = await Role.get_or_create(role=role_name.value)
        if created:
            print(f"  - Created role: {role_name.name}")
        else:
            print(f"  - Role already exists: {role_name.name}")

async def _create_user(username: str) -> Optional[Union[User, Any]]:
    """
    Helper to create a standard user.
    Returns the User object (Pydantic or ORM) or None on failure.
    """
    user_in = UserIn_Pydantic(
        username=username,
        email=f'{username}@gmail.com',
        hashed_password=f'Strong{username}123'
    )
    try:
        # users.create_user returns User_Pydantic
        created_user = await users.create_user(user_in)
        print(f"  - User created: {created_user.username}")
        print(f"  - with ID: {created_user.id}")
        return created_user
    except Exception as e:
        logger.warning(f"  - User creation skipped/failed for {username}: {e}")
        
        # Fallback: check if exists in DB
        existing_user = await User.get_or_none(username=username)
        if existing_user:
            print(f'  - User already exists: "{existing_user.username}"')
            print(f'  - with ID: {existing_user.id}')
            # Accessing related role safely if possible
            try:
                role = await existing_user.role
                print(f'  - with role: {role}')
            except Exception:
                pass
            return existing_user
        else:
            print(f"  - 500 INTERNAL ERROR - no {username} user in db!")
            return None

async def _create_admin(username: str) -> Optional[Union[User, Any]]:
    """
    Helper to create an admin user.
    """
    user_in = UserIn_Pydantic(
        username=username,
        email=f'{username}@gmail.com',
        hashed_password=f'Strong{username}123'
    )
    # This hash corresponds to the secret key expected by the admin creation endpoint
    secret_hash = "4b128a00cf42bc61c74a9013ecfa081e8d5e692e706db89b9af61dad39a8f3e1"
    
    try:
        created_user = await secret.create_admin_user(user_in, secret_hash)
        print(f"  - User created: {created_user.username}")
        print(f"  - with ID: {created_user.id}")
        return created_user
    except Exception as e:
        logger.warning(f"  - Admin creation skipped/failed for {username}: {e}")
        
        existing_user = await User.get_or_none(username=username)
        if existing_user:
            print(f'  - User already exists: "{existing_user.username}"')
            print(f'  - with ID: {existing_user.id}')
            return existing_user
        else:
            print(f"  - 500 INTERNAL ERROR - no {username} user in db!")
            return None

async def seed_users() -> Dict[str, Any]:
    """Seeds initial users and grants privileges."""
    print("Seeding initial data: Users")
    
    user1 = await _create_user("user")
    owner1 = await _create_user("owner1")
    owner2 = await _create_user("owner2")
    admin = await _create_admin("admin")
    
    # Grant owner privileges
    if owner1:
        try:
            await admin_api.grant_owner_privileges(owner1.id)
            print(f"  - Granted owner privileges to owner1")
        except Exception as e:
             logger.warning(f"  - Failed to grant privileges to owner1: {e}")

    if owner2:
        try:
            await admin_api.grant_owner_privileges(owner2.id)
            print(f"  - Granted owner privileges to owner2")
        except Exception as e:
            logger.warning(f"  - Failed to grant privileges to owner2: {e}")

    return {
        "user1": user1,
        "owner1": owner1,
        "owner2": owner2,
        "admin": admin
    }

async def seed_products(brand: Brand) -> List[Product]:
    """Seeds products for a specific brand."""
    products_file = "app/products_seed.json"
    created_products = []
    try:
        with open(products_file, "r", encoding="utf-8") as f:
            products_list = json.load(f)
        
        print(f"    - Seeding {len(products_list)} products for brand: {brand.name}")
        for p_data in products_list:
            product, created = await Product.get_or_create(
                name=p_data["name"],
                brand=brand,
                defaults={
                    "description": p_data["description"],
                    "base_price": p_data["base_price"],
                    "is_active": p_data["is_active"]
                }
            )
            created_products.append(product)
            if created:
                print(f"      + Created product: {product.name}")
            
    except FileNotFoundError:
        logger.warning(f"    - {products_file} not found, skipping product seeding")
    except Exception as e:
        print(f"    - Error seeding products: {e}")
    
    return created_products

async def seed_menu_full_structure(brand: Brand, brand_products: List[Product]) -> None:
    """Seeds menus, categories, and menu items for a brand."""
    menu_file = "app/menu_seed.json"
    category_file = "app/category_seed.json"
    menu_item_file = "app/menu-item_seed.json"

    try:
        # 1. Create Menus
        with open(menu_file, "r", encoding="utf-8") as f:
            menus_data = json.load(f)

        with open(category_file, "r", encoding="utf-8") as f:
            categories_data = json.load(f)
            
        with open(menu_item_file, "r", encoding="utf-8") as f:
            menu_items_data = json.load(f)

        for m_data in menus_data:
            menu, created = await Menu.get_or_create(
                name=m_data["name"],
                brand=brand
            )
            if created:
                print(f"    + Created menu: {menu.name}")

            # 2. Create Categories for this Menu
            category_map = {} # Name -> Category Object
            for c_data in categories_data:
                category, cat_created = await Category.get_or_create(
                    name=c_data["name"],
                    menu=menu
                )
                category_map[c_data["name"]] = category
                if cat_created:
                    print(f"      + Created category: {category.name}")

            # 3. Create Menu Items
            for item_data in menu_items_data:
                # Resolve Product (assuming product_id in seed file maps to index in brand_products)
                # product_id 1 -> index 0
                p_idx = item_data["product_id"] - 1
                if p_idx < 0 or p_idx >= len(brand_products):
                    logger.warning(f"      ! Invalid product_id {item_data['product_id']} in seed file")
                    continue
                
                product = brand_products[p_idx]
                
                # Resolve Category based on Tags
                target_category = None
                tags_list = item_data.get("tags", [])
                
                # Heuristic mapping
                for tag in tags_list:
                    if tag in category_map:
                         target_category = category_map[tag]
                         break
                    # Partial matches
                    for cat_name, cat_obj in category_map.items():
                         if cat_name in tag or tag in cat_name:
                             target_category = cat_obj
                             break
                    if target_category: break
                
                # Fallback if no tag matches
                if not target_category:
                     # Default to first category or specific "Inne" if exists, here just first
                     target_category = list(category_map.values())[0]

                # Create MenuItem
                menu_item, item_created = await MenuItem.get_or_create(
                    category=target_category,
                    product=product,
                    defaults={
                        "price": item_data["price"],
                        "is_available": item_data["is_available"]
                    }
                )

                if item_created:
                    # Add tags
                    for tag_name in tags_list:
                        tag, _ = await Tag.get_or_create(name=tag_name)
                        await menu_item.tags.add(tag)
                    print(f"      + Created menu item for {product.name} in {target_category.name}")

    except FileNotFoundError as e:
        logger.warning(f"    - Missing seed file: {e.filename}, skipping menu structure")
    except Exception as e:
        print(f"    - Error seeding menu structure: {e}")


async def seed_brands(owner_id: Any) -> None:
    """Seeds brands from JSON file."""
    brands_file = "app/brands_seed.json"
    try:
        with open(brands_file, "r", encoding="utf-8") as f:
            brands_list = json.load(f)
            
        brands_dict = {brand["name"]: brand for brand in brands_list}
        print(f"  - Loaded {len(brands_dict)} brands from JSON")
        
        for brand_name, brand_data in brands_dict.items():
            try:
                brand_in = BrandCreate(**brand_data)
                # create_brand_for_user returns Brand_Pydantic, we need ORM model for relations
                # So we fetch it again or modify api to return ORM. 
                # Simplest is to fetch by name.
                await admin_api.create_brand_for_user(owner_id, brand_in)
                print(f"    + Created/Checked brand: {brand_name}")
                
                brand_orm = await Brand.get(name=brand_name)
                
                # Seed Products
                brand_products = await seed_products(brand_orm)
                
                # Seed Menus, Categories, Items
                if brand_products:
                    await seed_menu_full_structure(brand_orm, brand_products)

            except Exception as e:
                 print(f"  - Brand {brand_name} error: {e}")

    except FileNotFoundError:
        logger.warning(f"  - {brands_file} not found, skipping brand seeding")
    except Exception as e:
        print(f"  - Error loading brands: {e}")

async def seed_kebab_points() -> None:
    """Seeds kebab points from JSON file."""
    k_points_file = "app/k_points.json"
    try:
        with open(k_points_file, "r", encoding="utf-8") as f:
            k_points_list = json.load(f)
            
        k_points = {point["name"]: point for point in k_points_list}
        print(f"  - Loaded {len(k_points)} kebab points from JSON")

        for k_point_name, k_point_data in k_points.items():
            try:
                photos_urls = k_point_data.pop("photos", [])
                k_point_in = KebabPointCreate(**k_point_data)
                
                created_point_pydantic = await admin_api.create_k_point(k_point_in)
                print(f"  + Created kebab point: {k_point_name}")
                
                if created_point_pydantic:
                    # Get ORM object to set relations
                    kp_orm = await KebabPoint.get(id=created_point_pydantic.id).prefetch_related('brand', 'brand__menu')
                    
                    # Link Photos
                    if photos_urls:
                        for url in photos_urls:
                             await KebabPointPhoto.create(url=url, kebab_point=kp_orm)
                        print(f"    + Added {len(photos_urls)} photos")
                    
                    # Link Menu (Assign the first menu of the brand)
                    if kp_orm.brand:
                        # Fetch menus for the brand (relation reverse lookup)
                        # We need to access the reverse relation 'menu' which is actually multiple menus
                        # brand__menu is a QuerySet
                        menus = await kp_orm.brand.menu.all()
                        if menus:
                            kp_orm.menu = menus[0]
                            await kp_orm.save()
                            print(f"    + Linked menu '{menus[0].name}' to kebab point")

            except Exception as e:
                print(f"  - Kebab point {k_point_name} exists or error: {e}")
                
    except FileNotFoundError:
        logger.warning(f"  - {k_points_file} not found, skipping kebab point seeding")
    except Exception as e:
        print(f"  = Error loading kebab points: {e}")

async def seed_reviews():
    """Seeds reviews from JSON file."""
    reviews_file = "app/reviews_seed.json"
    try:
        with open(reviews_file, "r", encoding="utf-8") as f:
            reviews_list = json.load(f)
        
        users = await User.all()
        kebab_points = await KebabPoint.all()

        if not users or not kebab_points:
            logger.warning("  - No users or kebab points to create reviews for.")
            return

        print(f"  - Loaded {len(reviews_list)} reviews from JSON")
        
        for kebab_point in kebab_points:
            num_reviews = random.randint(1, 5)
            for _ in range(num_reviews):
                review_data = random.choice(reviews_list)
                user = random.choice(users)
                
                await Review.create(
                    general_stars=review_data["general_stars"],
                    size_to_price_stars=review_data["size_to_price_stars"],
                    description=review_data["description"],
                    author=user,
                    kebab_point=kebab_point
                )
            
            await update_kebab_rating(kebab_point.id)
            print(f"    + Seeded reviews for {kebab_point.name}")

    except FileNotFoundError:
        logger.warning(f"  - {reviews_file} not found, skipping review seeding")
    except Exception as e:
        print(f"  - Error seeding reviews: {e}")

async def run_seeding():
    """Main entry point for the seeding process."""
    print("--- Starting Database Seeding ---")
    await seed_roles()
    users_map = await seed_users()
    
    owner1 = users_map.get("owner1")
    if owner1:
        await seed_brands(owner1.id)
    
    await seed_kebab_points()
    await seed_reviews()
    print("--- Database Seeding Completed ---")