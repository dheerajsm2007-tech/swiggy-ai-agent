from __future__ import annotations

from pydantic import BaseModel, Field
from typing import Any, Dict, List, Literal, Optional
import uuid


# ---------------------------------------------------------------------------
# Canonical MCP tool response — every tool returns exactly this shape.
# ---------------------------------------------------------------------------
class CanonicalResponse(BaseModel):
    success: bool
    data: Any = None
    error: Optional[str] = None

    @classmethod
    def ok(cls, data: Any) -> "CanonicalResponse":
        return cls(success=True, data=data, error=None)

    @classmethod
    def fail(cls, error: str) -> "CanonicalResponse":
        return cls(success=False, data=None, error=error)


# ---------------------------------------------------------------------------
# Chat API contracts
# ---------------------------------------------------------------------------
ResponseType = Literal["text", "restaurants", "menu", "cart", "order_status", "error"]


class ChatRequest(BaseModel):
    message: str = Field(..., min_length=1, max_length=2000)
    user_id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    session_id: Optional[str] = None


class ChatResponse(BaseModel):
    response: str
    type: ResponseType = "text"
    data: Optional[Dict[str, Any]] = None
    user_id: str
    session_id: str


# ---------------------------------------------------------------------------
# Cart / Order domain models
# ---------------------------------------------------------------------------
class CartItem(BaseModel):
    item_id: str
    item_name: str
    restaurant_key: str
    restaurant_name: str
    price: float
    quantity: int

    @property
    def subtotal(self) -> float:
        return self.price * self.quantity


class CartSummary(BaseModel):
    user_id: str
    items: List[Dict[str, Any]]
    total: float
    count: int
    restaurant_name: Optional[str] = None
    is_empty: bool = True


class HistoryEntry(BaseModel):
    role: str
    content: str
    timestamp: str


class HistoryResponse(BaseModel):
    user_id: str
    session_id: Optional[str]
    messages: List[Dict[str, Any]]
    count: int


class HealthResponse(BaseModel):
    status: str
    agent: str
    version: str
