"""
MCP Food Ordering Tools — all 7 tool functions.

Each function returns a CanonicalResponse — no raw strings, no list wrappers,
no mixed schemas.  The MCPExecutor calls these directly (in-process) and
additionally normalises any leaks via its _normalise() guard.

To expose as a real MCP server (stdio / SSE), wrap with FastMCP:
    from fastmcp import FastMCP
    mcp = FastMCP("food-ordering")
    # then decorate each function with @mcp.tool()
"""
from __future__ import annotations

import uuid
from datetime import datetime
from difflib import SequenceMatcher
from typing import List, Optional

import structlog

from db.database import CARTS, MENUS, ORDERS, RESTAURANTS, get_menu, get_restaurant, save_runtime_data
from schemas.models import CanonicalResponse

logger = structlog.get_logger()


# ---------------------------------------------------------------------------
# Helpers
# ---------------------------------------------------------------------------

def _is_veg_friendly(restaurant_key: str) -> bool:
    """Return True if ≥50 % of a restaurant's menu items are vegetarian."""
    menu = get_menu(restaurant_key)
    if not menu:
        return False
    veg_count = sum(1 for item in menu if item.get("is_veg", False))
    return (veg_count / len(menu)) >= 0.50


def _fuzzy_match_restaurant(query: str) -> Optional[str]:
    """Return the restaurant key whose name best matches query (threshold 0.45)."""
    q = query.lower().strip()
    # Exact key hit
    if q in RESTAURANTS:
        return q
    # Substring
    for key, rest in RESTAURANTS.items():
        if q in rest["name"].lower() or q in key:
            return key
    # Fuzzy
    best_key, best_score = None, 0.0
    for key, rest in RESTAURANTS.items():
        score = max(
            SequenceMatcher(None, q, rest["name"].lower()).ratio(),
            SequenceMatcher(None, q, key).ratio(),
        )
        if score > best_score:
            best_key, best_score = key, score
    return best_key if best_score >= 0.45 else None


def _fuzzy_match_item(item_query: str, restaurant_key: str) -> Optional[dict]:
    """Return the best-matching menu item for a restaurant."""
    q = item_query.lower().strip()
    menu = get_menu(restaurant_key)
    if not menu:
        return None
    # Substring match first
    for item in menu:
        if q in item["name"].lower():
            return item
    # Fuzzy
    best_item, best_score = None, 0.0
    for item in menu:
        score = SequenceMatcher(None, q, item["name"].lower()).ratio()
        if score > best_score:
            best_item, best_score = item, score
    return best_item if best_score >= 0.65 else None


# ---------------------------------------------------------------------------
# Tool 1: search_restaurants
# ---------------------------------------------------------------------------

_SEARCH_STOP_WORDS = frozenset({
    "find", "search", "show", "list", "me", "near", "my", "the", "a", "an",
    "restaurant", "restaurants", "place", "places", "food", "nearby", "available",
    "open", "some", "any", "good", "best", "top", "for", "with", "that",
    "serves", "serving", "have", "has", "recommend", "suggest", "want",
    "look", "looking", "around", "here", "in", "at", "from", "where",
    "can", "get", "give", "tell", "know", "see", "order",
})


async def search_restaurants(query: str) -> CanonicalResponse:
    """Search restaurants by name, cuisine, category, or dietary preference."""
    import re as _re
    q = query.lower().strip()

    is_veg_search = bool(_re.search(r"\bveg\b|\bvegetarian\b", q)) and "non" not in q

    # Tokenise query — strip stop words so "find pizza restaurants" → ["pizza"]
    keywords = [w for w in _re.findall(r"\b\w{3,}\b", q) if w not in _SEARCH_STOP_WORDS]

    # Generic queries with no meaningful keywords → return all open restaurants by rating
    if not keywords and not is_veg_search:
        all_open = sorted(
            [r for r in RESTAURANTS.values() if r["is_open"]],
            key=lambda r: r["rating"], reverse=True,
        )
        logger.info("search_restaurants_all", query=query)
        return CanonicalResponse.ok({"restaurants": all_open, "count": len(all_open), "query": query})

    results = []
    for rest in RESTAURANTS.values():
        if not rest["is_open"]:
            continue
        if is_veg_search and not _is_veg_friendly(rest["id"]):
            continue

        name_lower = rest["name"].lower()
        cuisine_lower = [c.lower() for c in rest["cuisine"]]
        tags_lower = rest["tags"]

        # Match if any keyword hits name, cuisine, or tags
        hit = (
            is_veg_search
            or any(kw in name_lower for kw in keywords)
            or any(kw in c for kw in keywords for c in cuisine_lower)
            or any(kw in t for kw in keywords for t in tags_lower)
        )
        if hit:
            results.append(rest)

    if not results:
        # Tell the user what cuisines we actually have instead of showing fake results
        available = sorted({c for r in RESTAURANTS.values() for c in r["cuisine"]})
        logger.info("search_restaurants_not_found", query=query, keywords=keywords)
        return CanonicalResponse.ok({
            "restaurants": [],
            "count": 0,
            "query": query,
            "not_found": True,
            "note": (
                f"Sorry, we don't have restaurants matching '{query}' right now. "
                f"Available cuisines: {', '.join(available[:10])}."
            ),
        })

    logger.info("search_restaurants", query=query, keywords=keywords, count=len(results), veg_filter=is_veg_search)
    return CanonicalResponse.ok({"restaurants": results, "count": len(results), "query": query})


# ---------------------------------------------------------------------------
# Tool 2: get_menu
# ---------------------------------------------------------------------------

async def get_menu_tool(restaurant_key: str) -> CanonicalResponse:
    """Get the full menu for a restaurant."""
    resolved_key = _fuzzy_match_restaurant(restaurant_key)
    if not resolved_key:
        return CanonicalResponse.fail(
            f"Restaurant '{restaurant_key}' not found. "
            "Try: dominos, kfc, mcdonalds, burger_king, subway, biryani_blues, wow_momo, pizza_hut, haldirams, barbeque_nation"
        )

    restaurant = get_restaurant(resolved_key)
    menu = get_menu(resolved_key)

    # Group by category
    categories: dict[str, list] = {}
    for item in menu:
        cat = item["category"]
        categories.setdefault(cat, []).append(item)

    logger.info("get_menu", restaurant=resolved_key, item_count=len(menu))
    return CanonicalResponse.ok({
        "restaurant": restaurant,
        "menu": menu,
        "categories": categories,
        "count": len(menu),
    })


# ---------------------------------------------------------------------------
# Tool 3: add_to_cart
# ---------------------------------------------------------------------------

async def add_to_cart(
    user_id: str,
    restaurant_key: str,
    item_name: str,
    quantity: int = 1,
) -> CanonicalResponse:
    """Add an item to the user's cart."""
    if quantity < 1:
        quantity = 1

    resolved_key = _fuzzy_match_restaurant(restaurant_key)
    if not resolved_key:
        return CanonicalResponse.fail(f"Restaurant '{restaurant_key}' not found.")

    item = _fuzzy_match_item(item_name, resolved_key)
    if not item:
        # Find closest item for a "did you mean?" hint
        menu = get_menu(resolved_key)
        q = item_name.lower().strip()
        best = max(menu, key=lambda i: SequenceMatcher(None, q, i["name"].lower()).ratio(), default=None)
        hint = f" Did you mean '{best['name']}'?" if best else ""
        return CanonicalResponse.fail(
            f"'{item_name}' was not found in {RESTAURANTS[resolved_key]['name']}'s menu.{hint} "
            "Say 'show menu' to see all available items."
        )

    cart = CARTS.setdefault(user_id, [])
    is_first_item = len(cart) == 0

    # Enforce single-restaurant cart
    if cart and cart[0]["restaurant_key"] != resolved_key:
        existing_rest = RESTAURANTS[cart[0]["restaurant_key"]]["name"]
        return CanonicalResponse.fail(
            f"Your cart already has items from {existing_rest}. "
            "Please remove them or checkout before ordering from a different restaurant."
        )

    # Increment if already in cart
    existing = next((i for i in cart if i["item_id"] == item["id"]), None)
    if existing:
        existing["quantity"] += quantity
    else:
        cart.append({
            "item_id": item["id"],
            "item_name": item["name"],
            "restaurant_key": resolved_key,
            "restaurant_name": RESTAURANTS[resolved_key]["name"],
            "price": item["price"],
            "quantity": quantity,
        })

    total = sum(i["price"] * i["quantity"] for i in cart)
    rest_info = RESTAURANTS[resolved_key]
    save_runtime_data()
    logger.info("add_to_cart", user_id=user_id, item=item["name"], qty=quantity)
    return CanonicalResponse.ok({
        "message": f"Added {quantity}× {item['name']} to your cart.",
        "added_item": item["name"],
        "quantity": quantity,
        "cart": cart,
        "total": total,
        "restaurant_name": rest_info["name"],
        "offers": rest_info.get("offers", []) if is_first_item else [],
        "is_first_item": is_first_item,
    })


# ---------------------------------------------------------------------------
# Tool 4: remove_from_cart
# ---------------------------------------------------------------------------

async def remove_from_cart(user_id: str, item_name: str) -> CanonicalResponse:
    """Remove an item (or all its quantity) from the user's cart."""
    cart = CARTS.get(user_id, [])
    if not cart:
        return CanonicalResponse.fail("Your cart is already empty.")

    q = item_name.lower().strip()
    new_cart = [i for i in cart if q not in i["item_name"].lower()]

    if len(new_cart) == len(cart):
        return CanonicalResponse.fail(f"'{item_name}' was not found in your cart.")

    CARTS[user_id] = new_cart
    total = sum(i["price"] * i["quantity"] for i in new_cart)
    save_runtime_data()
    logger.info("remove_from_cart", user_id=user_id, item=item_name)
    return CanonicalResponse.ok({
        "message": f"Removed '{item_name}' from your cart.",
        "cart": new_cart,
        "total": total,
        "count": len(new_cart),
        "is_empty": len(new_cart) == 0,
    })


# ---------------------------------------------------------------------------
# Tool 5: view_cart
# ---------------------------------------------------------------------------

async def view_cart(user_id: str) -> CanonicalResponse:
    """Return the user's current cart with minimum order warning if applicable."""
    cart = CARTS.get(user_id, [])
    total = sum(i["price"] * i["quantity"] for i in cart)
    restaurant_name = cart[0]["restaurant_name"] if cart else None

    min_order_warning: Optional[str] = None
    if cart:
        rest = RESTAURANTS.get(cart[0]["restaurant_key"], {})
        min_order = rest.get("minimum_order", 0)
        if total < min_order:
            shortfall = min_order - total
            min_order_warning = (
                f"Add ₹{shortfall} more to meet {restaurant_name}'s "
                f"minimum order of ₹{min_order}."
            )

    return CanonicalResponse.ok({
        "cart": cart,
        "total": total,
        "count": len(cart),
        "is_empty": len(cart) == 0,
        "restaurant_name": restaurant_name,
        "min_order_warning": min_order_warning,
    })


# ---------------------------------------------------------------------------
# Tool 6: track_order
# ---------------------------------------------------------------------------

async def track_order(order_id: str) -> CanonicalResponse:
    """Return real-time status for an order."""
    oid = order_id.upper().strip()
    order = ORDERS.get(oid)
    if not order:
        return CanonicalResponse.fail(
            f"Order '{oid}' not found. Make sure you're using the correct order ID (e.g. ORD-AB12CD34)."
        )
    return CanonicalResponse.ok(order)


# ---------------------------------------------------------------------------
# Tool 7: checkout
# ---------------------------------------------------------------------------

async def checkout(user_id: str) -> CanonicalResponse:
    """Place an order from the user's current cart."""
    cart = CARTS.get(user_id, [])
    if not cart:
        return CanonicalResponse.fail("Cannot checkout — your cart is empty.")

    order_id = f"ORD-{str(uuid.uuid4())[:8].upper()}"
    total = sum(i["price"] * i["quantity"] for i in cart)

    order = {
        "order_id": order_id,
        "user_id": user_id,
        "items": list(cart),          # snapshot
        "total": total,
        "status": "confirmed",
        "status_steps": [
            {"label": "Order Placed", "done": True},
            {"label": "Restaurant Accepted", "done": True},
            {"label": "Preparing Food", "done": False},
            {"label": "Out for Delivery", "done": False},
            {"label": "Delivered", "done": False},
        ],
        "placed_at": datetime.now().isoformat(),
        "estimated_delivery": "30-45 minutes",
        "restaurant_name": cart[0]["restaurant_name"],
    }

    ORDERS[order_id] = order
    CARTS[user_id] = []          # clear cart after checkout
    save_runtime_data()

    logger.info("checkout", user_id=user_id, order_id=order_id, total=total)
    return CanonicalResponse.ok({
        "order_id": order_id,
        "order": order,
        "message": f"🎉 Order {order_id} placed! Estimated delivery: 30–45 min.",
    })


# ---------------------------------------------------------------------------
# Tool 8: update_cart_quantity
# ---------------------------------------------------------------------------

async def update_cart_quantity(
    user_id: str,
    item_name: str,
    quantity: int,
) -> CanonicalResponse:
    """Update the quantity of an item already in the cart. Set quantity=0 to remove."""
    cart = CARTS.get(user_id, [])
    if not cart:
        return CanonicalResponse.fail("Your cart is empty.")

    q = item_name.lower().strip()
    target = next((i for i in cart if q in i["item_name"].lower()), None)
    if not target:
        return CanonicalResponse.fail(
            f"'{item_name}' was not found in your cart. "
            "Say 'show my cart' to see current items."
        )

    if quantity <= 0:
        CARTS[user_id] = [i for i in cart if q not in i["item_name"].lower()]
        action = f"Removed '{target['item_name']}' from your cart."
    else:
        target["quantity"] = quantity
        action = f"Updated '{target['item_name']}' quantity to {quantity}."

    updated_cart = CARTS.get(user_id, [])
    total = sum(i["price"] * i["quantity"] for i in updated_cart)
    save_runtime_data()
    logger.info("update_cart_quantity", user_id=user_id, item=item_name, qty=quantity)
    return CanonicalResponse.ok({
        "message": action,
        "cart": updated_cart,
        "total": total,
        "count": len(updated_cart),
        "is_empty": len(updated_cart) == 0,
    })
