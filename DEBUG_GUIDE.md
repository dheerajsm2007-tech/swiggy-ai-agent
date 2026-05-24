# Debug Guide

## Quick diagnostics

```bash
# 1. Is the server up?
curl http://localhost:8000/health

# 2. Dry-run intent routing (no LLM needed)
cd backend
python -c "
from agents.router import IntentRouter
r = IntentRouter()
print(r.route('order 2 momos from wow momo'))
print(r.route('show kfc menu'))
print(r.route('view my cart'))
"

# 3. Dry-run a tool call directly
python -c "
import asyncio
from tools.mcp_executor import MCPExecutor
e = MCPExecutor()
print(asyncio.run(e.execute('search_restaurants', query='pizza')))
"

# 4. Test add-to-cart tool
python -c "
import asyncio
from tools.mcp_executor import MCPExecutor
e = MCPExecutor()
result = asyncio.run(e.execute('add_to_cart', user_id='u1', restaurant_key='dominos', item_name='Margherita Pizza', quantity=2))
print(result)
"
```

---

## Common errors and fixes

### `'list' object has no attribute 'get'`
**Cause:** A tool returned a raw list instead of `CanonicalResponse`.
**Fix:** Check `_normalise()` in `mcp_executor.py`. The list-wrapper guard should handle it.
Trace which tool returned the list: check `tool_results` in the agent log.

### `KeyError: 'success'`
**Cause:** Tool returned a plain dict without the canonical shape.
**Fix:** The dict-without-`success` path in `_normalise()` wraps it. If this error
still surfaces, a tool is returning a Pydantic model that hasn't been serialised — call `.model_dump()`.

### `Agent not initialised yet (503)`
**Cause:** FastAPI lifespan startup still running.
**Fix:** Wait 2–3 seconds and retry. Check backend logs for startup errors.

### `anthropic.AuthenticationError`
**Cause:** Invalid or missing `ANTHROPIC_API_KEY`.
**Fix:** Edit `backend/.env`, paste a valid key, restart uvicorn.

### `LLM unavailable — running in rule-only mode`
**Cause:** `ANTHROPIC_API_KEY` is empty string.
**Effect:** Agent still works using rule-based responses; LLM generation is skipped.
**Fix:** Add the key to `.env`.

### Tool returns `success=False` with a missing-restaurant error
**Cause:** IntentRouter couldn't fuzzy-match the restaurant name.
**Fix:** Use the exact restaurant key or a clear name substring.
Try: "dominos", "kfc", "mcdonalds", "burger king", "subway",
"biryani blues", "wow momo", "pizza hut", "haldirams", "barbeque nation".

### Frontend shows restaurant cards but they look broken
**Cause:** The `data.restaurants` shape changed.
**Fix:** Open DevTools → Network → `/chat` response → check `data.restaurants` array shape.
Compare with `db/database.py` `RESTAURANTS` dict values.

### `retry_count` keeps growing / agent loops
**Cause:** Tool repeatedly fails and max retries aren't kicking in.
**Fix:** Check `settings.max_agent_retries` (default 2) in `config.py`.
The `_after_error` guard should return `"respond"` when `retry_count >= 2`.

---

## Structlog output

Logs go to stdout. Each line is JSON. Key fields:

| Field | Meaning |
|---|---|
| `event` | Log point name |
| `intent` | Classified intent |
| `confidence` | Router confidence |
| `tool` | Tool name called |
| `success` | Tool call result |
| `error` | Error message if any |
| `retry_count` | How many retries so far |

Example: filter by tool errors
```bash
uvicorn main:app --reload 2>&1 | python -c "
import sys, json
for line in sys.stdin:
    try:
        d = json.loads(line)
        if d.get('success') is False:
            print(d)
    except: pass
"
```

---

## State inspection

Add this to any node for a one-off debug dump:
```python
import json, structlog
log = structlog.get_logger()
log.debug("state_dump", **{k: str(v)[:200] for k, v in state.items()})
```

Never leave debug dumps in production code.

---

## Regression checklist after any backend change

- [ ] `GET /health` returns `{"status":"healthy","agent":"ready"}`
- [ ] `POST /chat {"message":"find pizza","user_id":"t1"}` returns `type:"restaurants"`
- [ ] `POST /chat {"message":"show dominos menu","user_id":"t1"}` returns `type:"menu"`
- [ ] Add → view cart → checkout flow completes without error
- [ ] Unknown query (`"asdfghjkl"`) returns graceful `type:"text"` response
- [ ] Two consecutive messages share the same `session_id` and memory persists
