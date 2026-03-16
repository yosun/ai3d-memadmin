"""Vertex AI Vector Search backend (stub – requires google-cloud-aiplatform)."""

from __future__ import annotations

import logging

from backend.config import settings
from backend.models import MemoryNode
from backend.vectorstore.base import VectorStore

logger = logging.getLogger(__name__)


class VertexVectorStore(VectorStore):
    """Placeholder implementation for Vertex AI Vector Search.

    This provides the interface contract.  Full implementation requires
    deploying a Matching Engine index + endpoint and using the
    google-cloud-aiplatform SDK for upsert/query.
    """

    def __init__(self):
        self.index_endpoint = settings.vertex_index_endpoint
        self.index_id = settings.vertex_index_id
        self._nodes: dict[str, MemoryNode] = {}  # in-memory fallback for dev

    async def initialize(self) -> None:
        if not self.index_endpoint:
            logger.warning(
                "VertexVectorStore: no VERTEX_INDEX_ENDPOINT set – "
                "falling back to in-memory store for local dev"
            )

    async def upsert(self, node: MemoryNode) -> None:
        self._nodes[node.id] = node

    async def upsert_batch(self, nodes: list[MemoryNode]) -> None:
        for n in nodes:
            self._nodes[n.id] = n

    async def search(self, embedding: list[float], top_k: int = 20) -> list[MemoryNode]:
        import numpy as np

        if not self._nodes:
            return []
        emb = np.array(embedding)
        scored = []
        for node in self._nodes.values():
            vec = np.array(node.embedding)
            sim = float(np.dot(emb, vec) / (np.linalg.norm(emb) * np.linalg.norm(vec) + 1e-9))
            scored.append((sim, node))
        scored.sort(key=lambda x: x[0], reverse=True)
        return [n for _, n in scored[:top_k]]

    async def get(self, node_id: str) -> MemoryNode | None:
        return self._nodes.get(node_id)

    async def get_all(self) -> list[MemoryNode]:
        return list(self._nodes.values())

    async def delete(self, node_id: str) -> None:
        self._nodes.pop(node_id, None)

    async def update_metadata(self, node_id: str, updates: dict) -> None:
        node = self._nodes.get(node_id)
        if node:
            node.metadata.update(updates)
