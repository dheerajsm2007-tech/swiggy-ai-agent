"""
FoodOrderingAgent — LangGraph StateGraph implementation.

Graph topology
──────────────
  START
    │
    ▼
  route_intent
    │
    ├─(HELP / UNKNOWN)──────────────────────► format_response ──► END
    │
    ├─(tool intent)
    │
    ▼
  extract_params
    │
    ▼
  execute_tool
    │
    ├─(success)───────────────────────────── ► format_response ──► END
    │
    └─(error)
         │
         ▼
       handle_error
         │
         ├─(retry < max)──────────────────► execute_tool
         │
         └─(max retries)─────────────────► format_response ──► END

Design decisions
────────────────
  • Every node is a pure async method that returns a PARTIAL AgentState dict.
  • Routing functions return Literal strings so edges are statically typed.
  • LLM is used only when confidence < 0.6 (extract_params) and for response
    generation (format_response).  We never call the LLM just to route.
  • All LLM calls are guarded — failures return graceful fallback strings.
  • No global state beyond `settings` and `memory_store`.
"""
from __future__ import annotations

import json
import uuid
from typing import Any, Dict, Literal, Optional

import structlog
from langchain_groq import ChatGroq
from langchain_core.messages import AIMessage, HumanMessage, SystemMessage
from langgraph.graph import END, StateGraph

from agents.router import IntentRouter
from agents.state import AgentState
from config import settings
from memory.conversation import memory_store
from schemas.models import CanonicalResponse, ChatResponse
from tools.mcp_executor import MCPExecutor

logger = structlog.get_logger()

# ---------------------------------------------------------------------------
# System prompt
# ---------------------------------------------------------------------------
_SYSTEM_PROMPT = """You are Swiggy AI — a friendly, expert food ordering assistant.

You help users:
• Discover restaurants by cuisine, name, mood, or dietary preference (veg/non-veg)
• Browse menus and get item recommendations
• Add / remove / update items in their cart
• Place and track orders

Tone: warm, concise, emoji-friendly (🍕 🍔 🥟).
When presenting structured data (restaurants, menus, cart), summarise it in 1–3 lines,
then say something helpful like "Want to add anything to your cart?"
Never invent item names or prices — only use data returned by tools.
If a tool fails, apologise and suggest what the user can do next.
If the tool result includes a 'min_order_warning', always mention it to the user.
If the tool result includes 'offers' (non-empty list), mention the current offer when confirming the first cart item.
If the tool result has 'not_found: true' and an empty restaurants list, tell the user that cuisine/restaurant isn't available and suggest alternatives from the 'note' field. Do NOT say restaurants were found.

CRITICAL RULES — follow these without exception:
• NEVER claim you added, removed, or changed anything unless the tool result explicitly confirms success.
• If the tool result shows an error or the cart data shows no items, report that honestly.
• If the user replies with just "yes", "ok", "sure", or similar confirmation without context, ask them to clarify what they'd like to do.
• Only describe cart contents that appear in the actual tool result — never invent or assume cart state.
• Always format prices as ₹{amount} — never as bare numbers."""

# ---------------------------------------------------------------------------
# Helper maps
# ---------------------------------------------------------------------------
_NEEDS_TOOL = frozenset(
    ["SEARCH", "MENU", "ADD_CART", "REMOVE_CART", "UPDATE_CART", "VIEW_CART", "TRACK_ORDER", "CHECKOUT"]
)


def _build_tool_kwargs(
    intent: str, params: Dict[str, Any], user_id: str, user_message: str
) -> Dict[str, Any]:
    """Translate AgentState.parameters into tool function kwargs."""
    if intent == "SEARCH":
        return {"query": params.get("query") or params.get("restaurant_key") or user_message}

    if intent == "MENU":
        return {"restaurant_key": params.get("restaurant_key", "")}

    if intent == "ADD_CART":
        return {
            "user_id": user_id,
            "restaurant_key": params.get("restaurant_key", ""),
            "item_name": params.get("item_name", ""),
            "quantity": params.get("quantity", 1),
        }

    if intent == "REMOVE_CART":
        return {
            "user_id": user_id,
            "item_name": params.get("item_name", ""),
        }

    if intent == "VIEW_CART":
        return {"user_id": user_id}

    if intent == "TRACK_ORDER":
        return {"order_id": params.get("order_id", "")}

    if intent == "UPDATE_CART":
        return {
            "user_id": user_id,
            "item_name": params.get("item_name", ""),
            "quantity": params.get("quantity", 1),
        }

    if intent == "CHECKOUT":
        return {"user_id": user_id}

    return {}


def _validate_tool_kwargs(intent: str, kwargs: Dict[str, Any]) -> Optional[str]:
    """Return an error message if required kwargs are missing, else None."""
    required: Dict[str, list[str]] = {
        "MENU": ["restaurant_key"],
        "ADD_CART": ["restaurant_key", "item_name"],
        "REMOVE_CART": ["item_name"],
        "UPDATE_CART": ["item_name"],
        "TRACK_ORDER": ["order_id"],
    }
    for field in required.get(intent, []):
        if not kwargs.get(field):
            friendly = {
                "restaurant_key": "a restaurant name",
                "item_name": "an item name",
                "order_id": "an order ID (e.g. ORD-AB12CD34)",
            }.get(field, field)
            return f"I need {friendly} to do that. Could you specify one?"
    return None


# ---------------------------------------------------------------------------
# Agent
# ---------------------------------------------------------------------------

class FoodOrderingAgent:
    def __init__(self) -> None:
        self._llm: Optional[ChatGroq] = self._init_llm()
        self._router = IntentRouter()
        self._executor = MCPExecutor()
        self._graph = self._build_graph()

    # ------------------------------------------------------------------
    # Initialisation
    # ------------------------------------------------------------------

    def _init_llm(self) -> Optional[ChatGroq]:
        if not settings.has_groq_key:
            logger.warning("groq_key_missing", msg="LLM unavailable — running in rule-only mode")
            return None
        return ChatGroq(
            model=settings.model_name,
            api_key=settings.groq_api_key,
            temperature=settings.llm_temperature,
            max_tokens=settings.llm_max_tokens,
        )

    def _build_graph(self) -> Any:
        wf = StateGraph(AgentState)

        wf.add_node("route_intent", self._route_intent_node)
        wf.add_node("extract_params", self._extract_params_node)
        wf.add_node("execute_tool", self._execute_tool_node)
        wf.add_node("format_response", self._format_response_node)
        wf.add_node("handle_error", self._handle_error_node)

        wf.set_entry_point("route_intent")

        wf.add_conditional_edges(
            "route_intent",
            self._after_route,
            {"execute": "extract_params", "respond": "format_response"},
        )
        wf.add_edge("extract_params", "execute_tool")
        wf.add_conditional_edges(
            "execute_tool",
            self._after_execute,
            {"success": "format_response", "error": "handle_error"},
        )
        wf.add_conditional_edges(
            "handle_error",
            self._after_error,
            {"retry": "execute_tool", "respond": "format_response"},
        )
        wf.add_edge("format_response", END)

        return wf.compile()

    # ------------------------------------------------------------------
    # Nodes
    # ------------------------------------------------------------------

    async def _route_intent_node(self, state: AgentState) -> Dict[str, Any]:
        user_message = state["messages"][-1].content
        intent, confidence, params = self._router.route(user_message)
        tool_name = self._router.tool_for(intent)
        response_type = self._router.response_type_for(intent)

        logger.info(
            "intent_routed",
            intent=intent,
            confidence=round(confidence, 2),
            tool=tool_name,
            params=params,
        )
        return {
            "intent": intent,
            "confidence": confidence,
            "parameters": params,
            "tool_name": tool_name,
            "response_type": response_type,
            "step_count": state.get("step_count", 0) + 1,
        }

    async def _extract_params_node(self, state: AgentState) -> Dict[str, Any]:
        """Optionally enrich parameters via LLM when rule confidence is low."""
        params = dict(state["parameters"])
        confidence = state.get("confidence", 1.0)
        intent = state["intent"]

        if confidence < 0.6 and self._llm:
            user_msg = state["messages"][-1].content
            ctx = memory_store.get_context_summary(state["session_id"])
            prompt = (
                f"Intent: {intent}\nUser message: {user_msg!r}\nRecent context:\n{ctx}\n\n"
                "Extract parameters as JSON with these optional keys:\n"
                "  restaurant_key, item_name, quantity (int), order_id, query\n"
                "Use null for keys not present.  Reply ONLY with valid JSON."
            )
            try:
                resp = await self._llm.ainvoke([HumanMessage(content=prompt)])
                extracted = json.loads(resp.content)
                for k, v in extracted.items():
                    if v is None:
                        continue
                    # LLM can always correct item selection; other keys only fill gaps
                    if k in ("item_name", "item_names"):
                        if isinstance(v, list) and v:
                            params["item_names"] = v
                            params["item_name"] = v[0]
                        elif isinstance(v, str) and v:
                            params["item_name"] = v
                            params["item_names"] = [v]
                    elif k not in params:
                        params[k] = v
            except Exception as exc:
                logger.warning("llm_param_extraction_failed", error=str(exc))

        return {
            "parameters": params,
            "step_count": state.get("step_count", 0) + 1,
        }

    async def _execute_tool_node(self, state: AgentState) -> Dict[str, Any]:
        intent = state["intent"]
        params = state["parameters"]
        user_id = state["user_id"]
        user_message = state["messages"][-1].content
        tool_name = state["tool_name"]
        tool_results = list(state.get("tool_results", []))

        # Multi-item ADD_CART: loop over each item in item_names list
        if intent == "ADD_CART":
            item_names: list[str] = params.get("item_names") or (
                [params["item_name"]] if params.get("item_name") else []
            )
            if not item_names:
                rest = params.get("restaurant_key", "the restaurant")
                return {
                    "error": (
                        f"I couldn't identify a menu item from your request. "
                        f"Try saying 'show menu for {rest}' to see available items, "
                        "then name the exact item you'd like."
                    ),
                    "tool_results": tool_results,
                    "step_count": state.get("step_count", 0) + 1,
                }
            restaurant_key = params.get("restaurant_key", "")
            if not restaurant_key:
                return {
                    "error": "I need a restaurant name. Which restaurant would you like to order from?",
                    "tool_results": tool_results,
                    "step_count": state.get("step_count", 0) + 1,
                }
            for item_name in item_names:
                result: CanonicalResponse = await self._executor.execute(
                    tool_name,
                    user_id=user_id,
                    restaurant_key=restaurant_key,
                    item_name=item_name,
                    quantity=params.get("quantity", 1),
                )
                tool_results.append(result.model_dump())
                if not result.success:
                    break
            last = tool_results[-1]
            return {
                "tool_results": tool_results,
                "error": last.get("error") if not last.get("success") else None,
                "step_count": state.get("step_count", 0) + 1,
            }

        # All other intents — single tool call
        kwargs = _build_tool_kwargs(intent, params, user_id, user_message)
        validation_error = _validate_tool_kwargs(intent, kwargs)
        if validation_error:
            return {
                "error": validation_error,
                "tool_results": tool_results,
                "step_count": state.get("step_count", 0) + 1,
            }

        result = await self._executor.execute(tool_name, **kwargs)
        tool_results.append(result.model_dump())

        return {
            "tool_results": tool_results,
            "error": result.error if not result.success else None,
            "step_count": state.get("step_count", 0) + 1,
        }

    async def _handle_error_node(self, state: AgentState) -> Dict[str, Any]:
        logger.warning(
            "tool_error_handled",
            error=state.get("error"),
            retry=state.get("retry_count", 0),
        )
        return {
            "retry_count": state.get("retry_count", 0) + 1,
            "step_count": state.get("step_count", 0) + 1,
        }

    async def _format_response_node(self, state: AgentState) -> Dict[str, Any]:
        intent = state["intent"]
        tool_results = state.get("tool_results", [])
        error = state.get("error")
        user_message = state["messages"][-1].content
        history = state.get("conversation_history", [])
        response_type = state.get("response_type", "text")

        last_result = tool_results[-1] if tool_results else None
        succeeded = last_result and last_result.get("success")
        tool_data = last_result.get("data") if succeeded else None

        if succeeded:
            text = await self._generate_response(user_message, intent, tool_data, None, history)
        elif error:
            text = await self._generate_response(user_message, intent, None, error, history)
        else:
            # HELP or UNKNOWN
            text = await self._generate_response(user_message, intent, None, None, history)

        response_data = tool_data if succeeded else None

        return {
            "response": text,
            "response_type": response_type if succeeded else "text",
            "response_data": response_data,
            "step_count": state.get("step_count", 0) + 1,
        }

    # ------------------------------------------------------------------
    # Edge routing functions
    # ------------------------------------------------------------------

    def _after_route(self, state: AgentState) -> Literal["execute", "respond"]:
        return "execute" if state["intent"] in _NEEDS_TOOL else "respond"

    def _after_execute(self, state: AgentState) -> Literal["success", "error"]:
        tool_results = state.get("tool_results", [])
        if tool_results and tool_results[-1].get("success"):
            return "success"
        return "error"

    def _after_error(self, state: AgentState) -> Literal["retry", "respond"]:
        return (
            "retry"
            if state.get("retry_count", 0) < settings.max_agent_retries
            else "respond"
        )

    # ------------------------------------------------------------------
    # LLM response generation
    # ------------------------------------------------------------------

    async def _generate_response(
        self,
        user_message: str,
        intent: str,
        data: Optional[Any],
        error: Optional[str],
        history: list,
    ) -> str:
        if not self._llm:
            return self._rule_based_response(intent, data, error)

        msgs = [SystemMessage(content=_SYSTEM_PROMPT)]

        # Inject recent conversation turns
        for entry in history[-6:]:
            cls = HumanMessage if entry["role"] == "user" else AIMessage
            msgs.append(cls(content=entry["content"]))

        # Build context block
        ctx_parts = [f"User: {user_message!r}", f"Detected intent: {intent}"]
        if data:
            ctx_parts.append(f"Tool returned:\n{json.dumps(data, indent=2)[:2000]}")
        if error:
            ctx_parts.append(f"Error: {error}")
        ctx_parts.append("Please respond naturally in 1–3 sentences.")
        msgs.append(HumanMessage(content="\n".join(ctx_parts)))

        try:
            resp = await self._llm.ainvoke(msgs)
            return resp.content
        except Exception as exc:
            logger.error("llm_response_failed", error=str(exc))
            return self._rule_based_response(intent, data, error)

    @staticmethod
    def _rule_based_response(
        intent: str, data: Optional[Any], error: Optional[str]
    ) -> str:
        """Deterministic fallback when LLM is unavailable."""
        if error:
            return f"Sorry, I couldn't complete that: {error}"
        if intent == "HELP" or intent == "UNKNOWN":
            return (
                "Hi! 👋 I can help you:\n"
                "• Search restaurants 🍽️\n"
                "• View menus 📋\n"
                "• Add items to cart 🛒\n"
                "• Track orders 📦\n"
                "What would you like to do?"
            )
        if intent == "SEARCH" and data:
            count = data.get("count", 0)
            return f"Found {count} restaurant(s) matching your search! Take a look 👇"
        if intent == "MENU" and data:
            rest = data.get("restaurant", {})
            return f"Here's the menu for {rest.get('name', 'the restaurant')} 👇"
        if intent in ("ADD_CART",) and data:
            return data.get("message", "Item added to your cart! 🛒")
        if intent == "VIEW_CART" and data:
            count = data.get("count", 0)
            if count == 0:
                return "Your cart is empty. Start by searching for restaurants! 🍽️"
            total = data.get("total", 0)
            return f"You have {count} item(s) in your cart totalling ₹{total:.0f}."
        if intent == "TRACK_ORDER" and data:
            order = data.get("order", data)
            return f"Order {order.get('order_id', '')} — Status: {order.get('status', 'unknown').title()} 🚚"
        if intent == "CHECKOUT" and data:
            return data.get("message", "Your order has been placed! 🎉")
        return "Done! Anything else I can help with?"

    # ------------------------------------------------------------------
    # Public entry point
    # ------------------------------------------------------------------

    async def process(
        self, message: str, user_id: str, session_id: str
    ) -> ChatResponse:
        history = memory_store.get_history(session_id)

        initial: AgentState = {
            "messages": [HumanMessage(content=message)],
            "conversation_history": history,
            "user_id": user_id,
            "session_id": session_id,
            "intent": "UNKNOWN",
            "confidence": 0.0,
            "tool_name": "",
            "parameters": {},
            "tool_results": [],
            "error": None,
            "retry_count": 0,
            "response": "",
            "response_type": "text",
            "response_data": None,
            "step_count": 0,
        }

        try:
            result = await self._graph.ainvoke(initial)
        except Exception as exc:
            logger.error("graph_invoke_failed", error=str(exc))
            result = {
                "response": "Something went wrong on my end. Please try again.",
                "response_type": "error",
                "response_data": None,
            }

        response_text = result.get("response") or "I couldn't process that. Please try again."

        # Persist to memory
        memory_store.add_message(session_id, "user", message)
        memory_store.add_message(session_id, "assistant", response_text)

        return ChatResponse(
            response=response_text,
            type=result.get("response_type", "text"),
            data=result.get("response_data"),
            user_id=user_id,
            session_id=session_id,
        )
