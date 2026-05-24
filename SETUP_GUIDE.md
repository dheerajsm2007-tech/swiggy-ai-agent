# Setup Guide

## Prerequisites

| Tool | Version |
|---|---|
| Python | 3.11+ |
| Node.js | 18+ |
| npm | 9+ |

---

## 1. Get an Anthropic API key

Sign up at https://console.anthropic.com and create an API key.

---

## 2. Backend setup

```bash
# Navigate to backend
cd swiggy-ai-agent/backend

# Create virtual environment
python -m venv venv

# Activate (Windows CMD)
venv\Scripts\activate

# Activate (Windows PowerShell)
.\venv\Scripts\Activate.ps1

# Activate (Mac/Linux)
source venv/bin/activate

# Install dependencies
pip install -r requirements.txt

# Create .env file
copy .env.example .env       # Windows
cp .env.example .env         # Mac/Linux

# Edit .env and paste your Anthropic API key
# ANTHROPIC_API_KEY=sk-ant-...

# Start the backend
uvicorn main:app --reload --port 8000
```

The API will be live at http://localhost:8000.
Interactive docs: http://localhost:8000/docs

---

## 3. Frontend setup

Open a second terminal:

```bash
# Navigate to frontend
cd swiggy-ai-agent/frontend

# Install dependencies
npm install

# Start the dev server
npm run dev
```

The app will be live at http://localhost:5173.

---

## 4. Verify everything works

```bash
# 1. Health check
curl http://localhost:8000/health

# Expected:
# {"status":"healthy","agent":"ready","version":"1.0.0"}

# 2. Send a chat message
curl -X POST http://localhost:8000/chat \
  -H "Content-Type: application/json" \
  -d '{"message":"find pizza restaurants","user_id":"test1"}'

# 3. Browse API docs
# Open: http://localhost:8000/docs
```

---

## 5. Sample conversations to test

Open http://localhost:5173 and try:

| User says | Expected |
|---|---|
| "find pizza restaurants" | Restaurant cards for Domino's and Pizza Hut |
| "show dominos menu" | Menu grouped by category |
| "add 2 margherita pizza from dominos" | Cart updated |
| "view my cart" | Cart summary with total |
| "checkout" | Order placed, order ID returned |
| "track order ORD-XXXXXXXX" | Order status tracker |
| "what can you do?" | Help text |

---

## 6. Production build

```bash
# Build frontend
cd frontend && npm run build

# The dist/ folder can be served by any static host or by FastAPI:
# pip install aiofiles
# app.mount("/", StaticFiles(directory="../frontend/dist", html=True), name="static")
```

---

## Environment variables reference

| Variable | Required | Default | Description |
|---|---|---|---|
| `ANTHROPIC_API_KEY` | **Yes** | — | Your Claude API key |
| `MODEL_NAME` | No | `claude-haiku-4-5-20251001` | Claude model to use |
| `HOST` | No | `0.0.0.0` | Server host |
| `PORT` | No | `8000` | Server port |
| `DEBUG` | No | `false` | Enable debug mode |
| `CORS_ORIGINS` | No | `http://localhost:5173,...` | Comma-separated CORS origins |

---

## Troubleshooting

**`ModuleNotFoundError`**
→ Make sure you're running `uvicorn main:app` from inside the `backend/` directory.

**`anthropic.AuthenticationError`**
→ Check that `ANTHROPIC_API_KEY` is set in `backend/.env`.

**Frontend shows "couldn't reach server"**
→ Confirm the backend is running on port 8000 and CORS origins include `http://localhost:5173`.

**`langgraph` version conflicts**
→ Run `pip install --upgrade langgraph langchain-anthropic langchain-core`.
