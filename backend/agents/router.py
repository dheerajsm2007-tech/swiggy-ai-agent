"""
IntentRouter — hybrid rule-based + LLM-assisted intent classification.

Design goals:
  • Fast O(1) rule matching for clear-cut utterances.
  • Confidence scoring to trigger LLM fallback only when needed.
  • Robust parameter extraction: restaurant fuzzy-match, item fuzzy-match,
    quantity (numeric + word), order-ID pattern.
  • No overlap between intents — patterns are mutually exclusive as possible.
"""
from __future__ import annotations

import re
from difflib import SequenceMatcher
from typing import Any, Dict, Optional, Tuple

from db.database import MENUS, RESTAURANTS


# ---------------------------------------------------------------------------
# Intent → (patterns, weight)
# Higher weight → intent wins on tie; "ADD_CART" beats "MENU" when both match.
# ---------------------------------------------------------------------------
_INTENT_RULES: Dict[str, Tuple[list[str], float]] = {
    "VIEW_CART": (
        [
            r"\b(view|show|see|display|what(?:'s| is) in|check)\s+(my\s+)?cart\b",
            r"\bmy\s+cart\b",
            r"\bcart\s+items?\b",
        ],
        0.90,
    ),
    "CHECKOUT": (
        [
            r"\b(checkout|check\s*out|place\s+order|confirm\s+order|pay(?:ment)?|proceed\s+to\s+pay)\b",
        ],
        0.90,
    ),
    "TRACK_ORDER": (
        [
            r"\b(track|where\s+is|status\s+of|check)\b.{0,30}\border\b",
            r"\border\s+status\b",
            r"\bORD-[A-Z0-9]{6,10}\b",
            r"\bdelivery\s+status\b",
        ],
        0.90,
    ),
    "REMOVE_CART": (
        [
            r"\b(remove|delete|cancel|drop|take\s+out|don'?t\s+want)\b.{0,30}\b(from\s+(?:my\s+)?cart|item|order)\b",
            r"\bremove\s+the\b",
        ],
        0.85,
    ),
    "ADD_CART": (
        [
            r"\b(add|order|want|get|give\s+me|i(?:'d| would) like|can i (get|have|order))\b",
            r"\b(\d+|one|two|three|four|five|six)\s+.{2,40}(pizza|burger|roll|momo|biryani|sub|naan|tikka|wings?|fries?|kebab|wrap|pasta|samosa|thali)\b",
        ],
        0.80,
    ),
    "MENU": (
        [
            r"\b(menu|dishes?|items?|food|what\s+do\s+they\s+(have|serve)|food\s+options?|what'?s?\s+(on\s+)?the\s+menu)\b",
            r"\b(show|see|view|display)\s+(the\s+)?menu\b",
            r"\btheir\s+menu\b",
        ],
        0.75,
    ),
    "SEARCH": (
        [
            r"\b(find|search|look\s+for|show|list|recommend|suggest)\b.{0,30}\b(restaurants?|places?|food)\b",
            r"\brestaurants?\b",
            r"\b(good|best|top)\s+(place|restaurant|option)s?\b",
            r"\bnear\s+me\b",
        ],
        0.70,
    ),
    "HELP": (
        [
            r"\b(help|what\s+can\s+you\s+do|how\s+do\s+i|guide|instructions?|features?)\b",
        ],
        0.65,
    ),
}

_WORD_TO_NUM = {
    "a": 1, "an": 1, "one": 1, "two": 2, "three": 3, "four": 4,
    "five": 5, "six": 6, "seven": 7, "eight": 8, "nine": 9, "ten": 10,
}

_INTENT_TO_TOOL = {
    "SEARCH": "search_restaurants",
    "MENU": "get_menu",
    "ADD_CART": "add_to_cart",
    "REMOVE_CART": "remove_from_cart",
    "VIEW_CART": "view_cart",
    "TRACK_ORDER": "track_order",
    "CHECKOUT": "checkout",
}

_INTENT_TO_RESPONSE_TYPE = {
    "SEARCH": "restaurants",
    "MENU": "menu",
    "ADD_CART": "cart",
    "REMOVE_CART": "cart",
    "VIEW_CART": "cart",
    "TRACK_ORDER": "order_status",
    "CHECKOUT": "cart",
    "HELP": "text",
    "UNKNOWN": "text",
}


class IntentRouter:
    # ------------------------------------------------------------------
    # Public API
    # ------------------------------------------------------------------

    def route(self, text: str) -> Tuple[str, float, Dict[str, Any]]:
        """Return (intent, confidence, parameters)."""
        intent, confidence = self._classify(text)
        params = self._extract_parameters(text, intent)
        return intent, confidence, params

    def tool_for(self, intent: str) -> str:
        return _INTENT_TO_TOOL.get(intent, "")

    def response_type_for(self, intent: str) -> str:
        return _INTENT_TO_RESPONSE_TYPE.get(intent, "text")

    # ------------------------------------------------------------------
    # Classification
    # ------------------------------------------------------------------

    def _classify(self, text: str) -> Tuple[str, float]:
        scored: Dict[str, float] = {}
        for intent, (patterns, weight) in _INTENT_RULES.items():
            hits = sum(
                1 for p in patterns if re.search(p, text, re.IGNORECASE)
            )
            if hits:
                scored[intent] = (hits / len(patterns)) * weight

        if not scored:
            return "UNKNOWN", 0.0

        best = max(scored, key=scored.__getitem__)
        return best, min(scored[best], 1.0)

    # ------------------------------------------------------------------
    # Parameter extraction
    # ------------------------------------------------------------------

    def _extract_parameters(self, text: str, intent: str) -> Dict[str, Any]:
        params: Dict[str, Any] = {}

        restaurant_key = self._extract_restaurant(text)
        if restaurant_key:
            params["restaurant_key"] = restaurant_key

        if intent in ("ADD_CART", "REMOVE_CART", "MENU"):
            item = self._extract_item(text, restaurant_key)
            if item:
                params["item_name"] = item

        if intent == "ADD_CART":
            params["quantity"] = self._extract_quantity(text)

        if intent == "TRACK_ORDER":
            match = re.search(r"\bORD-[A-Z0-9]{6,12}\b", text, re.IGNORECASE)
            if match:
                params["order_id"] = match.group(0).upper()

        if intent == "SEARCH" and not params.get("restaurant_key"):
            # Use the full message as a search query
            params["query"] = text.strip()

        return params

    def _extract_restaurant(self, text: str) -> Optional[str]:
        tl = text.lower()

        # Exact key or substring match
        for key, rest in RESTAURANTS.items():
            if key in tl or rest["name"].lower() in tl:
                return key

        # Fuzzy per word
        words = re.findall(r"\w+", tl)
        best_key, best_score = None, 0.0
        for key, rest in RESTAURANTS.items():
            name_parts = rest["name"].lower().split()
            for word in words:
                for part in name_parts:
                    score = SequenceMatcher(None, word, part).ratio()
                    if score > best_score:
                        best_key, best_score = key, score

        return best_key if best_score >= 0.75 else None

    def _extract_item(
        self, text: str, restaurant_key: Optional[str]
    ) -> Optional[str]:
        tl = text.lower()

        # Search relevant menus
        menus_to_check = (
            [MENUS[restaurant_key]]
            if restaurant_key and restaurant_key in MENUS
            else list(MENUS.values())
        )

        # Substring match
        for menu in menus_to_check:
            for item in menu:
                if item["name"].lower() in tl:
                    return item["name"]

        # Fuzzy
        best_item, best_score = None, 0.0
        for menu in menus_to_check:
            for item in menu:
                score = SequenceMatcher(None, item["name"].lower(), tl).ratio()
                if score > best_score:
                    best_item, best_score = item["name"], score

        return best_item if best_score >= 0.40 else None

    def _extract_quantity(self, text: str) -> int:
        # Numeric
        m = re.search(r"\b(\d+)\b", text)
        if m:
            return max(1, int(m.group(1)))
        # Word numbers
        tl = text.lower()
        for word, num in _WORD_TO_NUM.items():
            if re.search(rf"\b{re.escape(word)}\b", tl):
                return num
        return 1
