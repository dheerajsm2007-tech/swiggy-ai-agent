"""
In-memory data store for restaurants, menus, carts, and orders.
All restaurant/menu data lives here — never in config.py.
"""
from __future__ import annotations

import json
from pathlib import Path
from typing import Dict, List, Any

# ---------------------------------------------------------------------------
# Restaurant catalogue
# ---------------------------------------------------------------------------
RESTAURANTS: Dict[str, Dict[str, Any]] = {
    "dominos": {
        "id": "dominos",
        "name": "Domino's Pizza",
        "cuisine": ["Pizza", "Italian", "Fast Food"],
        "rating": 4.3,
        "rating_count": "12K+",
        "delivery_time": "25-35 min",
        "minimum_order": 199,
        "delivery_fee": 30,
        "image": "🍕",
        "address": "Multiple locations",
        "tags": ["pizza", "fast food", "bestseller", "value"],
        "is_open": True,
        "offers": ["30% off on orders above ₹399"],
    },
    "kfc": {
        "id": "kfc",
        "name": "KFC",
        "cuisine": ["Chicken", "Fast Food", "Burgers"],
        "rating": 4.1,
        "rating_count": "9.8K+",
        "delivery_time": "30-40 min",
        "minimum_order": 249,
        "delivery_fee": 40,
        "image": "🍗",
        "address": "Multiple locations",
        "tags": ["chicken", "fried", "fast food", "combo"],
        "is_open": True,
        "offers": ["Free Pepsi on orders above ₹499"],
    },
    "mcdonalds": {
        "id": "mcdonalds",
        "name": "McDonald's",
        "cuisine": ["Burgers", "Fast Food", "American"],
        "rating": 4.2,
        "rating_count": "18K+",
        "delivery_time": "20-30 min",
        "minimum_order": 149,
        "delivery_fee": 25,
        "image": "🍔",
        "address": "Multiple locations",
        "tags": ["burgers", "fast food", "kids", "quick"],
        "is_open": True,
        "offers": ["Buy 2 Get 1 Free on McFlurry"],
    },
    "burger_king": {
        "id": "burger_king",
        "name": "Burger King",
        "cuisine": ["Burgers", "Fast Food", "American"],
        "rating": 4.0,
        "rating_count": "7.2K+",
        "delivery_time": "25-35 min",
        "minimum_order": 179,
        "delivery_fee": 30,
        "image": "🍔",
        "address": "Multiple locations",
        "tags": ["burgers", "whopper", "fast food", "flame-grilled"],
        "is_open": True,
        "offers": ["Flat ₹50 off on first order"],
    },
    "subway": {
        "id": "subway",
        "name": "Subway",
        "cuisine": ["Sandwiches", "Healthy", "American"],
        "rating": 4.0,
        "rating_count": "5.1K+",
        "delivery_time": "20-30 min",
        "minimum_order": 199,
        "delivery_fee": 35,
        "image": "🥖",
        "address": "Multiple locations",
        "tags": ["subs", "healthy", "salads", "fresh"],
        "is_open": True,
        "offers": ["Sub of the Day — 20% off"],
    },
    "biryani_blues": {
        "id": "biryani_blues",
        "name": "Biryani Blues",
        "cuisine": ["Biryani", "Indian", "Mughlai"],
        "rating": 4.5,
        "rating_count": "22K+",
        "delivery_time": "35-45 min",
        "minimum_order": 299,
        "delivery_fee": 40,
        "image": "🍛",
        "address": "Multiple locations",
        "tags": ["biryani", "indian", "mughlai", "bestseller", "spicy"],
        "is_open": True,
        "offers": ["Free Raita on orders above ₹499"],
    },
    "wow_momo": {
        "id": "wow_momo",
        "name": "Wow Momo",
        "cuisine": ["Momos", "Chinese", "Asian"],
        "rating": 4.2,
        "rating_count": "8.6K+",
        "delivery_time": "25-35 min",
        "minimum_order": 149,
        "delivery_fee": 30,
        "image": "🥟",
        "address": "Multiple locations",
        "tags": ["momos", "dumplings", "chinese", "street food"],
        "is_open": True,
        "offers": ["10 Momos @ ₹99 till 5PM"],
    },
    "pizza_hut": {
        "id": "pizza_hut",
        "name": "Pizza Hut",
        "cuisine": ["Pizza", "Italian", "Fast Food"],
        "rating": 4.1,
        "rating_count": "10K+",
        "delivery_time": "30-40 min",
        "minimum_order": 249,
        "delivery_fee": 35,
        "image": "🍕",
        "address": "Multiple locations",
        "tags": ["pizza", "pan pizza", "pasta", "desserts"],
        "is_open": True,
        "offers": ["Medium pizza at ₹199"],
    },
    "haldirams": {
        "id": "haldirams",
        "name": "Haldiram's",
        "cuisine": ["Indian", "Snacks", "Sweets", "North Indian"],
        "rating": 4.4,
        "rating_count": "15K+",
        "delivery_time": "30-45 min",
        "minimum_order": 199,
        "delivery_fee": 30,
        "image": "🥘",
        "address": "Multiple locations",
        "tags": ["indian", "snacks", "sweets", "thali", "veg"],
        "is_open": True,
        "offers": ["Free mishri on orders above ₹599"],
    },
    "barbeque_nation": {
        "id": "barbeque_nation",
        "name": "Barbeque Nation",
        "cuisine": ["BBQ", "Indian", "Multi-cuisine"],
        "rating": 4.6,
        "rating_count": "31K+",
        "delivery_time": "40-55 min",
        "minimum_order": 499,
        "delivery_fee": 60,
        "image": "🔥",
        "address": "Multiple locations",
        "tags": ["bbq", "grill", "party", "premium", "non-veg"],
        "is_open": True,
        "offers": ["20% off on weekend orders"],
    },
}

# ---------------------------------------------------------------------------
# Menu catalogue — keyed by restaurant ID
# ---------------------------------------------------------------------------
MENUS: Dict[str, List[Dict[str, Any]]] = {
    "dominos": [
        {"id": "dom_margherita", "name": "Margherita Pizza", "category": "Pizza", "price": 299, "description": "Classic tomato sauce, fresh mozzarella, basil", "is_veg": True, "is_bestseller": True},
        {"id": "dom_pepperoni", "name": "Pepperoni Pizza", "category": "Pizza", "price": 399, "description": "Loaded with premium pepperoni slices", "is_veg": False, "is_bestseller": True},
        {"id": "dom_bbq_chicken", "name": "BBQ Chicken Pizza", "category": "Pizza", "price": 449, "description": "Smoky BBQ sauce, grilled chicken, onions", "is_veg": False, "is_bestseller": False},
        {"id": "dom_veggie", "name": "Veggie Supreme Pizza", "category": "Pizza", "price": 349, "description": "Capsicum, mushroom, olives, sweetcorn, jalapeño", "is_veg": True, "is_bestseller": False},
        {"id": "dom_cheesy_dips", "name": "Cheesy Dips", "category": "Sides", "price": 99, "description": "4 dipping sauces with garlic bread", "is_veg": True, "is_bestseller": False},
        {"id": "dom_garlic_bread", "name": "Garlic Bread Sticks", "category": "Sides", "price": 129, "description": "Crispy garlic bread sticks with cheese dip", "is_veg": True, "is_bestseller": True},
        {"id": "dom_pasta", "name": "Mac & Cheese Pasta", "category": "Pasta", "price": 199, "description": "Creamy mac and cheese in white sauce", "is_veg": True, "is_bestseller": False},
        {"id": "dom_choco_lava", "name": "Choco Lava Cake", "category": "Desserts", "price": 89, "description": "Warm chocolate cake with molten centre", "is_veg": True, "is_bestseller": True},
    ],
    "kfc": [
        {"id": "kfc_original_chicken", "name": "Original Recipe Chicken", "category": "Chicken", "price": 199, "description": "Crispy fried chicken with 11 herbs and spices", "is_veg": False, "is_bestseller": True},
        {"id": "kfc_zinger", "name": "Zinger Burger", "category": "Burgers", "price": 229, "description": "Spicy crispy chicken fillet in a sesame bun", "is_veg": False, "is_bestseller": True},
        {"id": "kfc_bucket_8", "name": "8-Pc Chicken Bucket", "category": "Buckets", "price": 699, "description": "8 pieces of KFC signature fried chicken", "is_veg": False, "is_bestseller": True},
        {"id": "kfc_hot_wings", "name": "Hot Wings", "category": "Chicken", "price": 159, "description": "6 spicy chicken wings, finger-licking good", "is_veg": False, "is_bestseller": False},
        {"id": "kfc_popcorn", "name": "Popcorn Chicken", "category": "Snacks", "price": 139, "description": "Crispy bite-sized chicken pieces", "is_veg": False, "is_bestseller": False},
        {"id": "kfc_fries", "name": "Seasoned Fries", "category": "Sides", "price": 99, "description": "KFC signature seasoned french fries", "is_veg": True, "is_bestseller": False},
        {"id": "kfc_coleslaw", "name": "Coleslaw", "category": "Sides", "price": 79, "description": "Creamy coleslaw salad", "is_veg": True, "is_bestseller": False},
        {"id": "kfc_krushers", "name": "Krusher Milkshake", "category": "Beverages", "price": 129, "description": "Thick creamy milkshake in chocolate or vanilla", "is_veg": True, "is_bestseller": False},
    ],
    "mcdonalds": [
        {"id": "mc_mcaloo", "name": "McAloo Tikki Burger", "category": "Burgers", "price": 59, "description": "Classic aloo tikki patty with fresh veggies", "is_veg": True, "is_bestseller": True},
        {"id": "mc_maharaja", "name": "Maharaja Mac", "category": "Burgers", "price": 189, "description": "Double chicken patty with special sauce", "is_veg": False, "is_bestseller": True},
        {"id": "mc_fries", "name": "World Famous Fries", "category": "Sides", "price": 119, "description": "Crispy golden fries lightly salted", "is_veg": True, "is_bestseller": True},
        {"id": "mc_nuggets", "name": "Chicken McNuggets (6pc)", "category": "Chicken", "price": 149, "description": "6 crispy golden chicken nuggets", "is_veg": False, "is_bestseller": False},
        {"id": "mc_mcflurry", "name": "McFlurry Oreo", "category": "Desserts", "price": 119, "description": "Creamy soft serve with Oreo cookie pieces", "is_veg": True, "is_bestseller": True},
        {"id": "mc_mcmuffin", "name": "Egg McMuffin", "category": "Breakfast", "price": 99, "description": "Egg, cheese and Canadian bacon on English muffin", "is_veg": False, "is_bestseller": False},
        {"id": "mc_wrap", "name": "Chicken Mexican Wrap", "category": "Wraps", "price": 169, "description": "Spicy chicken with salsa in a flour tortilla", "is_veg": False, "is_bestseller": False},
        {"id": "mc_happy_meal", "name": "Happy Meal", "category": "Combos", "price": 249, "description": "Burger + fries + drink + toy", "is_veg": True, "is_bestseller": False},
    ],
    "burger_king": [
        {"id": "bk_whopper", "name": "Whopper", "category": "Burgers", "price": 229, "description": "Flame-grilled beef patty with all the trimmings", "is_veg": False, "is_bestseller": True},
        {"id": "bk_veg_whopper", "name": "Veg Whopper", "category": "Burgers", "price": 199, "description": "Crispy veg patty with lettuce, tomato, onion", "is_veg": True, "is_bestseller": True},
        {"id": "bk_chicken_crispy", "name": "Crispy Chicken Burger", "category": "Burgers", "price": 169, "description": "Juicy crispy chicken fillet burger", "is_veg": False, "is_bestseller": False},
        {"id": "bk_onion_rings", "name": "Onion Rings", "category": "Sides", "price": 89, "description": "Crispy golden onion rings", "is_veg": True, "is_bestseller": False},
        {"id": "bk_king_fries", "name": "King Fries", "category": "Sides", "price": 109, "description": "Large crispy fries", "is_veg": True, "is_bestseller": False},
        {"id": "bk_sundae", "name": "Soft Serve Sundae", "category": "Desserts", "price": 69, "description": "Creamy soft serve with chocolate or strawberry", "is_veg": True, "is_bestseller": False},
    ],
    "subway": [
        {"id": "sub_veg_delite", "name": "Veggie Delite Sub", "category": "Subs", "price": 199, "description": "Fresh veggies in your choice of bread", "is_veg": True, "is_bestseller": True},
        {"id": "sub_chicken_teriyaki", "name": "Chicken Teriyaki Sub", "category": "Subs", "price": 279, "description": "Tender teriyaki glazed chicken strips", "is_veg": False, "is_bestseller": True},
        {"id": "sub_tuna", "name": "Tuna Sub", "category": "Subs", "price": 249, "description": "Chunky tuna salad with fresh veggies", "is_veg": False, "is_bestseller": False},
        {"id": "sub_meatball", "name": "Meatball Marinara Sub", "category": "Subs", "price": 249, "description": "Meatballs in tangy marinara sauce", "is_veg": False, "is_bestseller": False},
        {"id": "sub_salad", "name": "Garden Fresh Salad", "category": "Salads", "price": 149, "description": "Crisp greens with fresh veggies", "is_veg": True, "is_bestseller": False},
        {"id": "sub_cookie", "name": "Chocolate Chip Cookie", "category": "Desserts", "price": 49, "description": "Freshly baked chocolate chip cookie", "is_veg": True, "is_bestseller": False},
    ],
    "biryani_blues": [
        {"id": "bb_hyderabadi", "name": "Hyderabadi Chicken Biryani", "category": "Biryani", "price": 349, "description": "Fragrant basmati rice with tender chicken, dum-cooked", "is_veg": False, "is_bestseller": True},
        {"id": "bb_mutton", "name": "Mutton Biryani", "category": "Biryani", "price": 429, "description": "Slow-cooked mutton with aromatic spices", "is_veg": False, "is_bestseller": True},
        {"id": "bb_veg", "name": "Veg Biryani", "category": "Biryani", "price": 279, "description": "Mixed vegetables and paneer in fragrant rice", "is_veg": True, "is_bestseller": False},
        {"id": "bb_prawn", "name": "Prawn Biryani", "category": "Biryani", "price": 449, "description": "Coastal-style prawn biryani with curry leaves", "is_veg": False, "is_bestseller": False},
        {"id": "bb_dal", "name": "Dal Makhani", "category": "Curries", "price": 199, "description": "Creamy black lentils slow-cooked overnight", "is_veg": True, "is_bestseller": False},
        {"id": "bb_raita", "name": "Boondi Raita", "category": "Sides", "price": 79, "description": "Chilled yoghurt with boondi", "is_veg": True, "is_bestseller": False},
        {"id": "bb_gulab", "name": "Gulab Jamun (2pc)", "category": "Desserts", "price": 89, "description": "Soft milk-solid dumplings in rose syrup", "is_veg": True, "is_bestseller": False},
    ],
    "wow_momo": [
        {"id": "wm_steamed_chicken", "name": "Steamed Chicken Momos (8pc)", "category": "Momos", "price": 149, "description": "Juicy chicken-stuffed steamed dumplings", "is_veg": False, "is_bestseller": True},
        {"id": "wm_fried_veg", "name": "Fried Veg Momos (8pc)", "category": "Momos", "price": 129, "description": "Crispy golden fried veg dumplings", "is_veg": True, "is_bestseller": True},
        {"id": "wm_pan_fired", "name": "Pan-Fried Chicken Momos (8pc)", "category": "Momos", "price": 169, "description": "Golden pan-fried chicken momos with sauce", "is_veg": False, "is_bestseller": False},
        {"id": "wm_afghani", "name": "Afghani Momos (6pc)", "category": "Momos", "price": 189, "description": "Creamy white sauce marinated chicken momos", "is_veg": False, "is_bestseller": True},
        {"id": "wm_soup", "name": "Clear Chicken Soup", "category": "Soups", "price": 99, "description": "Light clear broth with chicken and veggies", "is_veg": False, "is_bestseller": False},
        {"id": "wm_noodles", "name": "Schezwan Noodles", "category": "Noodles", "price": 149, "description": "Spicy schezwan fried noodles", "is_veg": True, "is_bestseller": False},
    ],
    "pizza_hut": [
        {"id": "ph_pan_pizza", "name": "Pan Pizza Margherita", "category": "Pizza", "price": 329, "description": "Thick crust pan pizza with tomato and cheese", "is_veg": True, "is_bestseller": True},
        {"id": "ph_chicken_supreme", "name": "Chicken Supreme Pizza", "category": "Pizza", "price": 499, "description": "Loaded with chicken, capsicum, mushrooms", "is_veg": False, "is_bestseller": True},
        {"id": "ph_pasta", "name": "Penne Arrabbiata", "category": "Pasta", "price": 249, "description": "Spicy tomato sauce penne pasta", "is_veg": True, "is_bestseller": False},
        {"id": "ph_wings", "name": "Smoky BBQ Wings (6pc)", "category": "Starters", "price": 299, "description": "Saucy BBQ chicken wings", "is_veg": False, "is_bestseller": False},
        {"id": "ph_choco_mousse", "name": "Choco Mousse Cake", "category": "Desserts", "price": 119, "description": "Rich chocolate mousse cake slice", "is_veg": True, "is_bestseller": False},
    ],
    "haldirams": [
        {"id": "hal_thali", "name": "Rajasthani Thali", "category": "Thali", "price": 349, "description": "Dal bati churma, sabzi, raita, dessert", "is_veg": True, "is_bestseller": True},
        {"id": "hal_samosa", "name": "Samosa (2pc)", "category": "Snacks", "price": 49, "description": "Crispy potato-filled pastry", "is_veg": True, "is_bestseller": True},
        {"id": "hal_chole_bhature", "name": "Chole Bhature", "category": "Main Course", "price": 179, "description": "Spiced chickpeas with fluffy deep-fried bread", "is_veg": True, "is_bestseller": True},
        {"id": "hal_gulab_jamun", "name": "Gulab Jamun (4pc)", "category": "Sweets", "price": 99, "description": "Soft milk dumplings in sugar syrup", "is_veg": True, "is_bestseller": False},
        {"id": "hal_aloo_tikki", "name": "Aloo Tikki Chaat", "category": "Snacks", "price": 99, "description": "Spiced potato patties with chutneys and yoghurt", "is_veg": True, "is_bestseller": False},
        {"id": "hal_lassi", "name": "Sweet Lassi", "category": "Beverages", "price": 89, "description": "Thick sweet yoghurt drink", "is_veg": True, "is_bestseller": False},
    ],
    "barbeque_nation": [
        {"id": "bbq_chicken_tikka", "name": "Chicken Tikka", "category": "Grills", "price": 349, "description": "Juicy char-grilled chicken tikka", "is_veg": False, "is_bestseller": True},
        {"id": "bbq_seekh", "name": "Seekh Kebab", "category": "Grills", "price": 299, "description": "Minced lamb seekh kebab from the grill", "is_veg": False, "is_bestseller": True},
        {"id": "bbq_paneer", "name": "Paneer Tikka", "category": "Grills", "price": 279, "description": "Marinated paneer cubes, grilled to perfection", "is_veg": True, "is_bestseller": False},
        {"id": "bbq_prawn", "name": "Prawn on Grill", "category": "Grills", "price": 449, "description": "Tiger prawns marinated in spicy masala", "is_veg": False, "is_bestseller": False},
        {"id": "bbq_dal", "name": "Bukhara Dal", "category": "Mains", "price": 249, "description": "Rich slow-cooked black lentil dal", "is_veg": True, "is_bestseller": False},
        {"id": "bbq_naan", "name": "Garlic Naan", "category": "Breads", "price": 79, "description": "Freshly baked garlic naan from tandoor", "is_veg": True, "is_bestseller": False},
        {"id": "bbq_kulfi", "name": "Kesar Pista Kulfi", "category": "Desserts", "price": 149, "description": "Traditional saffron and pistachio kulfi", "is_veg": True, "is_bestseller": True},
    ],
}

# ---------------------------------------------------------------------------
# Runtime mutable stores — kept as module-level dicts for simplicity.
# In production, replace with a proper database/Redis.
# ---------------------------------------------------------------------------

# user_id -> list of cart item dicts
CARTS: Dict[str, List[Dict[str, Any]]] = {}

# order_id -> order dict
ORDERS: Dict[str, Dict[str, Any]] = {}

# ---------------------------------------------------------------------------
# Runtime persistence — carts and orders survive server restarts
# ---------------------------------------------------------------------------

_RUNTIME_DATA_PATH = Path(__file__).parent.parent / "data" / "cart_orders.json"


def _load_runtime_data() -> None:
    if _RUNTIME_DATA_PATH.exists():
        try:
            data = json.loads(_RUNTIME_DATA_PATH.read_text(encoding="utf-8"))
            CARTS.update(data.get("carts", {}))
            ORDERS.update(data.get("orders", {}))
        except Exception:
            pass


def save_runtime_data() -> None:
    try:
        _RUNTIME_DATA_PATH.parent.mkdir(parents=True, exist_ok=True)
        _RUNTIME_DATA_PATH.write_text(
            json.dumps({"carts": CARTS, "orders": ORDERS}, ensure_ascii=False, indent=2),
            encoding="utf-8",
        )
    except Exception:
        pass


_load_runtime_data()


def get_all_restaurants() -> List[Dict[str, Any]]:
    return list(RESTAURANTS.values())


def get_restaurant(key: str) -> Dict[str, Any] | None:
    return RESTAURANTS.get(key)


def find_restaurant_key(name_or_key: str) -> str | None:
    """Case-insensitive lookup by key or partial name match."""
    candidate = name_or_key.lower().strip()
    if candidate in RESTAURANTS:
        return candidate
    for key, rest in RESTAURANTS.items():
        if candidate in rest["name"].lower() or candidate in key:
            return key
    return None


def get_menu(restaurant_key: str) -> List[Dict[str, Any]]:
    return MENUS.get(restaurant_key, [])
