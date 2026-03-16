"""Abstract vector store interface."""

from __future__ import annotations

from abc import ABC, abstractmethod

from backend.models import MemoryNode


class VectorStore(ABC):
    """Pluggable vector store backend."""

    @abstractmethod
    async def initialize(self) -> None:
        """Create collection/index if needed."""

    @abstractmethod
    async def upsert(self, node: MemoryNode) -> None:
        """Insert or update a single node."""

    @abstractmethod
    async def upsert_batch(self, nodes: list[MemoryNode]) -> None:
        """Insert or update many nodes."""

    @abstractmethod
    async def search(
        self, embedding: list[float], top_k: int = 20
    ) -> list[MemoryNode]:
        """Return nearest neighbours."""

    @abstractmethod
    async def get(self, node_id: str) -> MemoryNode | None:
        """Fetch a single node by id."""

    @abstractmethod
    async def get_all(self) -> list[MemoryNode]:
        """Return every stored node (use with care)."""

    @abstractmethod
    async def delete(self, node_id: str) -> None:
        """Delete a node."""

    @abstractmethod
    async def update_metadata(self, node_id: str, updates: dict) -> None:
        """Patch metadata fields on an existing node."""
