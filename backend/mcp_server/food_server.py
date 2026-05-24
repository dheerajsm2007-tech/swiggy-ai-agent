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

from db.database import CARTS, MENUS, ORDERS, RESTAURANTS, get_menu, get_restaurant
from schemas.models import CanonicalResponse

logger = structlog.get_logger()


# ---------------------------------------------------------------------------
# Helpers
# ---------------------------------------------------------------------------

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
    return best_item if best_score >= 0.40 else None


# ---------------------------------------------------------------------------
# Tool 1: search_restaurants
# ---------------------------------------------------------------------------

async def search_restaurants(query: str) -> CanonicalResponse:
    """Search restaurants by name, cuisine, or category."""
    q = query.lower().strip()
    results = []

    for rest in RESTAURANTS.values():
        hit = (
            q in rest["name"].lower()
            or any(q in c.lower() for c in rest["cuisine"])
            or any(q in t.lower() for t in rest["tags"])
        )
        if hit:
            results.append(rest)

    if not results:
        # Return all open restaurants when no specific match
        results = [r for r in RESTAURANTS.values() if r["is_open"]]

    logger.info("search_restaurants", query=query, count=len(results))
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
        return CanonicalResponse.fail(
            f"Item '{item_name}' not found in {RESTAURANTS[resolved_key]['name']}'s menu. "
            "Use get_menu to see available items."
        )

    cart = CARTS.setdefault(user_id, [])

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
    logger.info("add_to_cart", user_id=user_id, item=item["name"], qty=quantity)
    return CanonicalResponse.ok({
        "message": f"Added {quantity}× {item['name']} to your cart.",
        "added_item": item["name"],
        "quantity": quantity,
        "cart": cart,
        "total": total,
        "restaurant_name": RESTAURANTS[resolved_key]["name"],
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
    logger.info("remove_from_cart", user_id=user_id, item=item_name)
    return CanonicalResponse.ok({
        "message": f"Removed '{item_name}' from your cart.",
        "cart": new_cart,
        "total": total,
    })


# ---------------------------------------------------------------------------
# Tool 5: view_cart
# ---------------------------------------------------------------------------

async def view_cart(user_id: str) -> CanonicalResponse:
    """Return the user's current cart."""
    cart = CARTS.get(user_id, [])
    total = sum(i["price"] * i["quantity"] for i in cart)
    restaurant_name = cart[0]["restaurant_name"] if cart else None

    return CanonicalResponse.ok({
        "cart": cart,
        "total": total,
        "count": len(cart),
        "is_empty": len(cart) == 0,
        "restaurant_name": restaurant_name,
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

    logger.info("checkout", user_id=user_id, order_id=order_id, total=total)
    return CanonicalResponse.ok({
        "order_id": order_id,
        "order": order,
        "message": f"🎉 Order {order_id} placed! Estimated delivery: 30–45 min.",
    })
