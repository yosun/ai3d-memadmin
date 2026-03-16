"""AI3D memAdmin – shared configuration."""

from __future__ import annotations

from pydantic_settings import BaseSettings
from typing import Literal


class Settings(BaseSettings):
    # Google AI
    google_api_key: str = ""
    google_genai_use_vertexai: bool = False
    google_cloud_project: str = ""
    google_cloud_location: str = "us-central1"

    # Embedding
    embedding_model: str = "gemini-embedding-2-preview"
    embedding_dim: int = 768

    # Vector store
    vector_store_backend: Literal["qdrant", "vertex"] = "qdrant"
    qdrant_url: str = "http://localhost:6333"
    qdrant_collection: str = "semantic_memory"
    vertex_index_endpoint: str = ""
    vertex_index_id: str = ""

    # Server
    api_host: str = "0.0.0.0"
    api_port: int = 8080
    ws_port: int = 8081

    # Atlas
    atlas_landmark_count: int = 64
    atlas_dim: int = 3

    model_config = {"env_file": ".env", "env_file_encoding": "utf-8", "extra": "ignore"}


settings = Settings()
