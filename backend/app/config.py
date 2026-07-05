from functools import lru_cache

from pydantic_settings import BaseSettings, SettingsConfigDict


class Settings(BaseSettings):
    model_config = SettingsConfigDict(env_file=".env", env_file_encoding="utf-8")

    cohere_api_key: str = ""
    cohere_chat_model: str = "command-a-03-2025"
    jwt_secret: str = ""
    storage_path: str = "./storage/documents"
    chroma_persist_path: str = "./storage/chroma"
    sqlite_path: str = "./storage/app.db"
    embedding_model: str = "all-MiniLM-L6-v2"
    cors_origins: str = "http://localhost:5173,http://127.0.0.1:5173"

    @property
    def cors_origin_list(self) -> list[str]:
        return [origin.strip() for origin in self.cors_origins.split(",") if origin.strip()]


@lru_cache
def get_settings() -> Settings:
    return Settings()
