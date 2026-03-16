"""Factory function for vector store backends."""

from __future__ import annotations

from backend.config import settings
from backend.vectorstore.base import VectorStore


def create_vector_store() -> VectorStore:
    """Return the configured vector store backend."""
    backend = settings.vector_store_backend
    if backend == "qdrant":
        from backend.vectorstore.qdrant_store import QdrantVectorStore

        return QdrantVectorStore()
    elif backend == "vertex":
        from backend.vectorstore.vertex_store import VertexVectorStore

        return VertexVectorStore()
    else:
        raise ValueError(f"Unknown vector store backend: {backend}")
