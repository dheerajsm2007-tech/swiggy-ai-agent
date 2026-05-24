# Swiggy AI — Claude Code Guidance

> **READ THIS BEFORE TOUCHING ANY FILE.**
> This document defines the architectural contracts that Claude Code must
> respect. Violating these contracts causes the exact bugs listed below.

---

## Architecture overview

```
Frontend (React/TS/Vite)
  └── POST /chat ──────────────────────────────► FastAPI (main.py)
                                                    │
                                              FoodOrderingAgent
                                                    │
                                             LangGraph StateGraph
                                            ┌───────┴────────┐
                                      IntentRouter    MCPExecutor
                                                           │
                                                   food_server.py
                                                   (7 tool fns)
                                                           │
                                                     db/database.py
                                                   (in-memory store)
```

---

## Canonical tool response schema — NEVER deviate

**Every** MCP tool function must return a `CanonicalResponse`:

```python
{
    "success": True | False,
    "data": {...},   # any JSON-serialisable value
    "error": None | "human-readable error string"
}
```

### Rules
- `success=True` → `data` is populated, `error` is `None`
- `success=False` → `data` is `None`, `error` is a string
- **Never** return raw strings, plain dicts, or list-wrapped MCP artifacts
- `MCPExecutor._normalise()` is the last-resort guard — fix the source first

---

## Module responsibilities

| File | Purpose |
|---|---|
| `config.py` | Single `Settings` instance. API keys, server cfg only. No data. |
| `db/database.py` | All restaurant/menu/cart/order data. No business logic. |
| `schemas/models.py` | `CanonicalResponse`, `ChatRequest`, `ChatResponse`, Pydantic models |
| `mcp_server/food_server.py` | 7 pure async tool functions — all return `CanonicalResponse` |
| `tools/mcp_executor.py` | Dispatch + normalise. **Single point of truth for tool calls.** |
| `memory/conversation.py` | Per-session rolling conversation history. Singleton `memory_store`. |
| `agents/state.py` | `AgentState` TypedDict. Used everywhere; never bypass. |
| `agents/router.py` | `IntentRouter` — classify intent, extract parameters. |
| `agents/food_agent.py` | LangGraph `StateGraph`. All business logic lives here. |
| `main.py` | FastAPI routes. Thin — delegate to agent/executor only. |

---

## LangGraph state rules

- **Always** pass the full initial `AgentState` dict to `graph.ainvoke()`
- **Always** return a *partial* dict from each node (only keys the node changes)
- LangGraph merges partials — nodes must NOT re-emit unchanged keys
- `messages` uses `add_messages` reducer — append, don't replace the list
- The `retry_count` field resets to 0 on each new `process()` call

---

## Intent → tool mapping

| Intent | Tool name | Response type |
|---|---|---|
| SEARCH | search_restaurants | restaurants |
| MENU | get_menu | menu |
| ADD_CART | add_to_cart | cart |
| REMOVE_CART | remove_from_cart | cart |
| VIEW_CART | view_cart | cart |
| TRACK_ORDER | track_order | order_status |
| CHECKOUT | checkout | cart |
| HELP | — (LLM only) | text |
| UNKNOWN | — (LLM only) | text |

---

## Known bugs to prevent (recurring)

1. **List-wrapped MCP outputs** `[{"type":"text","text":"{...}"}]`
   → Fix: `MCPExecutor._normalise()` handles it. Never return lists from tools.

2. **`'list' object has no attribute 'get'`**
   → Fix: always call `result.data`, never index the result directly.

3. **`AgentState` created but ignored**
   → Fix: always initialise all 14 keys in `food_agent.process()`.

4. **Router intent overlap** (MENU triggering ADD_CART)
   → Fix: patterns are ordered by priority weight in `router.py`.

5. **Duplicate env loading** (multiple `load_dotenv()` calls)
   → Fix: `pydantic-settings` handles `.env` loading. No `load_dotenv()` anywhere.

6. **Dead Groq init**
   → Fix: Groq is optional. Only initialise `ChatAnthropic`. Remove Groq stubs.

7. **Response generation success path not returning state**
   → Fix: every `_*_node` method returns a dict even on success paths.

8. **Config containing restaurant data**
   → Fix: all data lives in `db/database.py` only.

---

## Coding conventions

- Python 3.11+, async/await throughout
- Pydantic v2 for all models
- `structlog` for logging — never `print()`
- No bare `except:` — catch specific exceptions
- Type annotations on every function signature
- No commented-out code, no `TODO` left in production paths
- Import from module roots: `from agents.state import AgentState`

---

## Testing commands

```bash
# Unit test router
python -c "from agents.router import IntentRouter; r=IntentRouter(); print(r.route('order 2 margherita from dominos'))"

# Integration test: POST /chat
curl -X POST http://localhost:8000/chat \
  -H 'Content-Type: application/json' \
  -d '{"message":"find pizza restaurants","user_id":"test1"}'

# Health check
curl http://localhost:8000/health
```

---

## Do NOT

- Do not rewrite the LangGraph topology without updating this file
- Do not add a second `Settings` instantiation
- Do not skip `MCPExecutor.execute()` to call tool functions directly
- Do not add new intents without updating `_INTENT_TO_TOOL` and `_INTENT_TO_RESPONSE_TYPE` in `food_agent.py`
- Do not use synchronous `requests` in async contexts
