"""
AgentState — the single source of truth threaded through every LangGraph node.

Rules:
  • Every node receives the full state and returns a PARTIAL dict of only the
    keys it mutated.  LangGraph merges them; nothing is lost.
  • `messages` uses the add_messages reducer so each node can append without
    having to read and re-emit the whole list.
  • Never instantiate AgentState directly outside the agent — use the
    factory function `initial_state()`.
"""
from __future__ import annotations

from typing import Annotated, Any, Dict, List, Optional

from langchain_core.messages import BaseMessage
from langgraph.graph.message import add_messages
from typing_extensions import TypedDict


class AgentState(TypedDict):
    # ── conversation ────────────────────────────────────────────────────
    messages: Annotated[List[BaseMessage], add_messages]
    conversation_history: List[Dict[str, Any]]   # memory_store snapshot

    # ── identity ─────────────────────────────────────────────────────────
    user_id: str
    session_id: str

    # ── routing ──────────────────────────────────────────────────────────
    intent: str            # SEARCH | MENU | ADD_CART | REMOVE_CART | UPDATE_CART | VIEW_CART | TRACK_ORDER | CHECKOUT | HELP | UNKNOWN
    confidence: float      # 0.0 – 1.0
    tool_name: str         # resolved MCP tool name (empty for HELP/UNKNOWN)
    parameters: Dict[str, Any]

    # ── execution ────────────────────────────────────────────────────────
    tool_results: List[Dict[str, Any]]   # accumulated CanonicalResponse.model_dump() entries
    error: Optional[str]
    retry_count: int

    # ── response ─────────────────────────────────────────────────────────
    response: str
    response_type: str           # maps to ChatResponse.type
    response_data: Optional[Dict[str, Any]]

    # ── meta ─────────────────────────────────────────────────────────────
    step_count: int
