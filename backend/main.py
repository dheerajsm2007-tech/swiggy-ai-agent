"""
FastAPI application entry point.

Start with:
    cd backend
    uvicorn main:app --reload --port 8000
"""
from __future__ import annotations

import uuid
from contextlib import asynccontextmanager
from typing import Any, Dict, Optional

import structlog
from fastapi import FastAPI, HTTPException, Query
from fastapi.middleware.cors import CORSMiddleware

from agents.food_agent import FoodOrderingAgent
from config import settings
from db.database import CARTS, ORDERS
from memory.conversation import memory_store
from schemas.models import (
    CartSummary,
    ChatRequest,
    ChatResponse,
    HealthResponse,
    HistoryResponse,
)
from tools.mcp_executor import MCPExecutor

logger = structlog.get_logger()

# ---------------------------------------------------------------------------
# Lifespan — initialise heavyweight resources once
# ---------------------------------------------------------------------------

_agent: Optional[FoodOrderingAgent] = None
_executor: Optional[MCPExecutor] = None


@asynccontextmanager
async def lifespan(app: FastAPI):
    global _agent, _executor
    logger.info("startup", msg="Initialising FoodOrderingAgent…")
    _agent = FoodOrderingAgent()
    _executor = MCPExecutor()
    logger.info("startup_complete", llm_available=_agent._llm is not None)
    yield
    logger.info("shutdown")


# ---------------------------------------------------------------------------
# Application
# ---------------------------------------------------------------------------

app = FastAPI(
    title=settings.app_name,
    version=settings.app_version,
    description="AI-powered conversational food ordering assistant.",
    docs_url="/docs",
    redoc_url="/redoc",
    lifespan=lifespan,
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=settings.cors_origins_list,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


# ---------------------------------------------------------------------------
# Dependency guard
# ---------------------------------------------------------------------------

def _get_agent() -> FoodOrderingAgent:
    if _agent is None:
        raise HTTPException(status_code=503, detail="Agent not initialised yet.")
    return _agent


def _get_executor() -> MCPExecutor:
    if _executor is None:
        raise HTTPException(status_code=503, detail="Executor not initialised yet.")
    return _executor


# ---------------------------------------------------------------------------
# Routes
# ---------------------------------------------------------------------------

@app.get("/health", response_model=HealthResponse, tags=["meta"])
async def health() -> HealthResponse:
    return HealthResponse(
        status="healthy",
        agent="ready" if _agent is not None else "starting",
        version=settings.app_version,
    )


@app.post("/chat", response_model=ChatResponse, tags=["chat"])
async def chat(request: ChatRequest) -> ChatResponse:
    agent = _get_agent()
    session_id = request.session_id or str(uuid.uuid4())
    logger.info(
        "chat_request",
        user_id=request.user_id,
        session_id=session_id,
        message_preview=request.message[:60],
    )
    return await agent.process(
        message=request.message,
        user_id=request.user_id,
        session_id=session_id,
    )


@app.get("/history/{user_id}", response_model=HistoryResponse, tags=["chat"])
async def get_history(
    user_id: str,
    session_id: Optional[str] = Query(default=None),
) -> HistoryResponse:
    if session_id:
        messages = memory_store.get_history(session_id)
    else:
        # Return an empty list — caller should supply session_id
        messages = []
    return HistoryResponse(
        user_id=user_id,
        session_id=session_id,
        messages=messages,
        count=len(messages),
    )


@app.get("/cart/{user_id}", response_model=CartSummary, tags=["cart"])
async def get_cart(user_id: str) -> CartSummary:
    cart = CARTS.get(user_id, [])
    total = sum(i["price"] * i["quantity"] for i in cart)
    return CartSummary(
        user_id=user_id,
        items=cart,
        total=total,
        count=len(cart),
        restaurant_name=cart[0]["restaurant_name"] if cart else None,
        is_empty=len(cart) == 0,
    )


@app.post("/cart/add", tags=["cart"])
async def add_to_cart(
    user_id: str,
    restaurant_key: str,
    item_name: str,
    quantity: int = 1,
) -> Dict[str, Any]:
    executor = _get_executor()
    result = await executor.execute(
        "add_to_cart",
        user_id=user_id,
        restaurant_key=restaurant_key,
        item_name=item_name,
        quantity=quantity,
    )
    if not result.success:
        raise HTTPException(status_code=400, detail=result.error)
    return result.data or {}


@app.post("/cart/remove", tags=["cart"])
async def remove_from_cart(user_id: str, item_name: str) -> Dict[str, Any]:
    executor = _get_executor()
    result = await executor.execute(
        "remove_from_cart", user_id=user_id, item_name=item_name
    )
    if not result.success:
        raise HTTPException(status_code=400, detail=result.error)
    return result.data or {}


@app.post("/cart/checkout", tags=["cart"])
async def checkout(user_id: str) -> Dict[str, Any]:
    executor = _get_executor()
    result = await executor.execute("checkout", user_id=user_id)
    if not result.success:
        raise HTTPException(status_code=400, detail=result.error)
    return result.data or {}


@app.get("/track/{order_id}", tags=["orders"])
async def track_order(order_id: str) -> Dict[str, Any]:
    oid = order_id.upper()
    order = ORDERS.get(oid)
    if not order:
        raise HTTPException(status_code=404, detail=f"Order '{oid}' not found.")
    return order


@app.get("/restaurants", tags=["discovery"])
async def list_restaurants(query: Optional[str] = Query(default=None)) -> Dict[str, Any]:
    executor = _get_executor()
    result = await executor.execute("search_restaurants", query=query or "")
    return result.data or {}


@app.get("/menu/{restaurant_key}", tags=["discovery"])
async def get_menu(restaurant_key: str) -> Dict[str, Any]:
    executor = _get_executor()
    result = await executor.execute("get_menu", restaurant_key=restaurant_key)
    if not result.success:
        raise HTTPException(status_code=404, detail=result.error)
    return result.data or {}
