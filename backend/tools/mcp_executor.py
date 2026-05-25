"""
MCPExecutor — single point of entry for all tool calls.

Responsibilities:
  1. Dispatch to the correct tool function by name.
  2. Normalise every return value to CanonicalResponse.
  3. Catch *all* exceptions so the agent always gets a valid response object.

Bug prevention — this class closes all known past failure modes:
  • list-wrapped MCP payloads   → _normalise() unwraps them
  • raw JSON strings            → _normalise() parses them
  • plain dicts without success → _normalise() wraps them
  • unexpected exceptions       → caught and returned as CanonicalResponse.fail()
"""
from __future__ import annotations

import json
from typing import Any, Callable, Coroutine

import structlog

from mcp_server.food_server import (
    add_to_cart,
    checkout,
    get_menu_tool,
    remove_from_cart,
    search_restaurants,
    track_order,
    update_cart_quantity,
    view_cart,
)
from schemas.models import CanonicalResponse

logger = structlog.get_logger()

# ---------------------------------------------------------------------------
# Tool registry — add new tools here only; nothing else changes
# ---------------------------------------------------------------------------
_TOOL_REGISTRY: dict[str, Callable[..., Coroutine[Any, Any, CanonicalResponse]]] = {
    "search_restaurants": search_restaurants,
    "get_menu": get_menu_tool,
    "add_to_cart": add_to_cart,
    "remove_from_cart": remove_from_cart,
    "update_cart_quantity": update_cart_quantity,
    "view_cart": view_cart,
    "track_order": track_order,
    "checkout": checkout,
}


class MCPExecutor:
    """Executes MCP-style tool functions and guarantees a CanonicalResponse."""

    # ------------------------------------------------------------------
    # Public API
    # ------------------------------------------------------------------

    async def execute(self, tool_name: str, **kwargs: Any) -> CanonicalResponse:
        if tool_name not in _TOOL_REGISTRY:
            available = ", ".join(_TOOL_REGISTRY)
            return CanonicalResponse.fail(
                f"Unknown tool '{tool_name}'. Available: {available}"
            )

        tool_fn = _TOOL_REGISTRY[tool_name]
        try:
            raw = await tool_fn(**kwargs)
            result = self._normalise(raw)
            logger.debug(
                "mcp_tool_executed",
                tool=tool_name,
                success=result.success,
                error=result.error,
            )
            return result

        except TypeError as exc:
            logger.error("mcp_param_error", tool=tool_name, error=str(exc))
            return CanonicalResponse.fail(
                f"Invalid parameters for tool '{tool_name}': {exc}"
            )
        except Exception as exc:
            logger.error("mcp_tool_exception", tool=tool_name, error=str(exc))
            return CanonicalResponse.fail(
                f"Tool '{tool_name}' raised an unexpected error: {exc}"
            )

    # ------------------------------------------------------------------
    # Normalisation — handles every historical failure mode
    # ------------------------------------------------------------------

    def _normalise(self, raw: Any) -> CanonicalResponse:
        # Already the right type
        if isinstance(raw, CanonicalResponse):
            return raw

        # MCP list-wrapper artifact: [{"type": "text", "text": "{...}"}]
        if isinstance(raw, list):
            if raw and isinstance(raw[0], dict) and "text" in raw[0]:
                try:
                    parsed = json.loads(raw[0]["text"])
                    return self._normalise(parsed)
                except (json.JSONDecodeError, KeyError):
                    pass
            # Plain list — wrap it
            return CanonicalResponse.ok({"items": raw})

        # JSON string
        if isinstance(raw, str):
            try:
                parsed = json.loads(raw)
                return self._normalise(parsed)
            except json.JSONDecodeError:
                return CanonicalResponse.ok({"message": raw})

        # Dict with canonical keys
        if isinstance(raw, dict):
            if "success" in raw:
                try:
                    return CanonicalResponse(**raw)
                except Exception:
                    pass
            return CanonicalResponse.ok(raw)

        # Scalar or unknown type
        return CanonicalResponse.ok({"value": raw})

    # ------------------------------------------------------------------
    # Introspection helpers
    # ------------------------------------------------------------------

    @staticmethod
    def available_tools() -> list[str]:
        return list(_TOOL_REGISTRY)
