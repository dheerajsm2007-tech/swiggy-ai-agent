from __future__ import annotations

from pydantic_settings import BaseSettings, SettingsConfigDict
from pydantic import field_validator
from typing import List


class Settings(BaseSettings):
    model_config = SettingsConfigDict(
        env_file=".env",
        env_file_encoding="utf-8",
        extra="ignore",
        case_sensitive=False,
    )

    # LLM credentials — only loaded once via pydantic-settings
    anthropic_api_key: str = ""
    groq_api_key: str = ""
    model_name: str = "llama-3.3-70b-versatile"

    # Server
    host: str = "0.0.0.0"
    port: int = 8000
    debug: bool = False
    cors_origins: str = "http://localhost:5173,http://localhost:3000"

    # Application
    app_name: str = "Swiggy AI Food Ordering Assistant"
    app_version: str = "1.0.0"
    max_conversation_history: int = 20
    max_agent_steps: int = 10
    max_agent_retries: int = 2
    llm_temperature: float = 0.1
    llm_max_tokens: int = 1024

    @property
    def cors_origins_list(self) -> List[str]:
        return [o.strip() for o in self.cors_origins.split(",") if o.strip()]

    @property
    def has_anthropic_key(self) -> bool:
        return bool(self.anthropic_api_key)

    @property
    def has_groq_key(self) -> bool:
        return bool(self.groq_api_key)


# Single module-level instance — import from here everywhere
settings = Settings()
