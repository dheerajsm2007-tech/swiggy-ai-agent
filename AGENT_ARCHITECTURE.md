# Agent Architecture

## LangGraph StateGraph

```
                     ┌─────────────┐
                     │ route_intent│
                     └──────┬──────┘
                            │
             ┌──────────────┴───────────────┐
             │ intent in NEEDS_TOOL?        │
             │                              │
      YES ───┤                              ├─── NO (HELP/UNKNOWN)
             │                              │
             ▼                              ▼
    ┌───────────────┐              ┌──────────────────┐
    │ extract_params│              │  format_response │──► END
    └───────┬───────┘              └──────────────────┘
            │
            ▼
    ┌───────────────┐
    │  execute_tool │
    └───────┬───────┘
            │
    ┌───────┴────────┐
    │ success?       │
    │                │
  YES               NO
    │                │
    ▼                ▼
┌─────────┐    ┌──────────────┐
│ format  │    │ handle_error │
│response │    └──────┬───────┘
└────┬────┘           │
     │       ┌────────┴────────┐
     │       │ retry_count < 2?│
     │       │                 │
     │     YES               NO
     │       │                 │
     │       ▼                 ▼
     │  execute_tool      format_response
     │                         │
     └─────────────────────────┘
                  │
                 END
```

## Node responsibilities

### `route_intent`
- Calls `IntentRouter.route(user_message)`
- Sets: `intent`, `confidence`, `tool_name`, `response_type`, `parameters`
- Never calls LLM

### `extract_params`
- If `confidence < 0.6` AND LLM available → LLM JSON extraction
- Merges LLM-extracted params with rule-extracted params
- Sets: `parameters` (enriched)

### `execute_tool`
- Builds `tool_kwargs` from `parameters` + `user_id`
- Validates required kwargs (returns error string if missing)
- Calls `MCPExecutor.execute(tool_name, **tool_kwargs)`
- Appends result to `tool_results`
- Sets: `tool_results`, `error`

### `handle_error`
- Increments `retry_count`
- Logs the error
- Does NOT modify `parameters` (retry reuses same params)

### `format_response`
- Calls `_generate_response()` with LLM or falls back to rule-based
- Sets: `response`, `response_type`, `response_data`

## IntentRouter

Rule-based classification using regex patterns with confidence weights.

Priority order (highest wins on tie):
1. VIEW_CART (0.90)
2. CHECKOUT (0.90)
3. TRACK_ORDER (0.90)
4. REMOVE_CART (0.85)
5. ADD_CART (0.80)
6. MENU (0.75)
7. SEARCH (0.70)
8. HELP (0.65)

Parameter extraction:
- **Restaurant**: exact key match → substring → fuzzy (threshold 0.75)
- **Item**: substring match → fuzzy (threshold 0.40)
- **Quantity**: numeric regex → word numbers ("two", "three")
- **Order ID**: `ORD-[A-Z0-9]{6,12}` pattern

LLM fallback triggers when confidence < 0.60.

## MCPExecutor

Single dispatch table:

```python
_TOOL_REGISTRY = {
    "search_restaurants": search_restaurants,
    "get_menu":           get_menu_tool,
    "add_to_cart":        add_to_cart,
    "remove_from_cart":   remove_from_cart,
    "view_cart":          view_cart,
    "track_order":        track_order,
    "checkout":           checkout,
}
```

Normalisation layers (in order):
1. Already `CanonicalResponse` → pass through
2. List with `{"type":"text","text":"..."}` → parse inner JSON
3. Plain list → wrap as `{"items": [...]}`
4. JSON string → parse, recurse
5. Dict with `success` key → `CanonicalResponse(**dict)`
6. Plain dict → `CanonicalResponse.ok(dict)`
7. Everything else → `CanonicalResponse.ok({"value": raw})`

## Memory

`ConversationMemory` is a module-level singleton (`memory_store`).

- Keyed by `session_id` (not `user_id`)
- Rolling window: last `max_conversation_history` (default 20) messages
- `get_context_summary()` produces a ≤1200 char summary for LLM prompts
- Written at the **end** of `FoodOrderingAgent.process()` (after graph completes)

## Data flow for a typical "add to cart" request

```
User: "add 2 margherita pizza from dominos"
  │
  ▼ route_intent
  intent=ADD_CART, confidence=0.85
  params={restaurant_key:"dominos", item_name:"Margherita Pizza", quantity:2}
  tool_name="add_to_cart"
  │
  ▼ extract_params
  confidence >= 0.6, no LLM needed
  params unchanged
  │
  ▼ execute_tool
  kwargs={user_id, restaurant_key:"dominos", item_name:"Margherita Pizza", quantity:2}
  MCPExecutor.execute("add_to_cart", ...)
    → add_to_cart() in food_server.py
    → CanonicalResponse.ok({message, cart, total})
  tool_results=[{success:True, data:{...}}]
  │
  ▼ format_response (success path)
  LLM: "Added 2× Margherita Pizza (₹598 total). Want anything else? 🍕"
  response_type="cart"
  response_data={cart:[...], total:598}
  │
  ▼ ChatResponse returned to frontend
  {response:"...", type:"cart", data:{...}}
```
