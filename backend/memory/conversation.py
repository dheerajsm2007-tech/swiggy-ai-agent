"""
Per-session conversation memory.

Design choices:
  • Keyed by session_id (not user_id) so a user can have multiple chat windows.
  • Trims to settings.max_conversation_history entries (rolling window).
  • get_context_summary() produces a compact string for LLM prompts.
  • Singleton `memory_store` — import and use directly.
"""
from __future__ import annotations

import json
from collections import defaultdict
from datetime import datetime
from pathlib import Path
from typing import Any, Dict, List, Optional

from config import settings

_PERSIST_PATH = Path(__file__).parent.parent / "data" / "conversations.json"


class ConversationMemory:
    def __init__(self) -> None:
        self._store: Dict[str, List[Dict[str, Any]]] = defaultdict(list)
        self._load()

    def _load(self) -> None:
        if _PERSIST_PATH.exists():
            try:
                data = json.loads(_PERSIST_PATH.read_text(encoding="utf-8"))
                for session_id, messages in data.items():
                    self._store[session_id] = messages
            except Exception:
                pass

    def _save(self) -> None:
        try:
            _PERSIST_PATH.parent.mkdir(parents=True, exist_ok=True)
            _PERSIST_PATH.write_text(
                json.dumps(dict(self._store), ensure_ascii=False, indent=2),
                encoding="utf-8",
            )
        except Exception:
            pass

    # ------------------------------------------------------------------
    # Write
    # ------------------------------------------------------------------

    def add_message(
        self,
        session_id: str,
        role: str,
        content: str,
        metadata: Optional[Dict[str, Any]] = None,
    ) -> None:
        entry: Dict[str, Any] = {
            "role": role,
            "content": content,
            "timestamp": datetime.now().isoformat(),
        }
        if metadata:
            entry.update(metadata)

        self._store[session_id].append(entry)

        # Rolling trim
        limit = settings.max_conversation_history
        if len(self._store[session_id]) > limit:
            self._store[session_id] = self._store[session_id][-limit:]

        self._save()

    # ------------------------------------------------------------------
    # Read
    # ------------------------------------------------------------------

    def get_history(self, session_id: str) -> List[Dict[str, Any]]:
        return list(self._store[session_id])

    def get_last_n(self, session_id: str, n: int = 6) -> List[Dict[str, Any]]:
        return self._store[session_id][-n:]

    def get_context_summary(self, session_id: str, max_chars: int = 1200) -> str:
        """Compact string suitable for injecting into LLM system prompts."""
        recent = self.get_last_n(session_id, n=10)
        if not recent:
            return ""
        lines = []
        for msg in recent:
            role_label = "User" if msg["role"] == "user" else "Assistant"
            snippet = msg["content"][:150].replace("\n", " ")
            lines.append(f"{role_label}: {snippet}")
        raw = "\n".join(lines)
        return raw[:max_chars]

    # ------------------------------------------------------------------
    # Management
    # ------------------------------------------------------------------

    def clear(self, session_id: str) -> None:
        self._store[session_id] = []

    def all_sessions(self) -> List[str]:
        return list(self._store.keys())

    def session_info(self, session_id: str) -> Dict[str, Any]:
        hist = self._store[session_id]
        return {
            "session_id": session_id,
            "message_count": len(hist),
            "first_message_at": hist[0]["timestamp"] if hist else None,
            "last_message_at": hist[-1]["timestamp"] if hist else None,
        }


# Module-level singleton — `from memory.conversation import memory_store`
memory_store = ConversationMemory()
