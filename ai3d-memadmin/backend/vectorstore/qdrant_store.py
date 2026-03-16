"""Qdrant-backed vector store implementation."""

from __future__ import annotations

import logging

from qdrant_client import AsyncQdrantClient, models

from backend.config import settings
from backend.models import MemoryNode
from backend.vectorstore.base import VectorStore

logger = logging.getLogger(__name__)


class QdrantVectorStore(VectorStore):
    def __init__(
        self,
        url: str | None = None,
        collection: str | None = None,
        dim: int | None = None,
    ):
        self.url = url or settings.qdrant_url
        self.collection = collection or settings.qdrant_collection
        self.dim = dim or settings.embedding_dim
        self._client: AsyncQdrantClient | None = None

    async def _get_client(self) -> AsyncQdrantClient:
        if self._client is None:
            self._client = AsyncQdrantClient(url=self.url)
        return self._client

    async def initialize(self) -> None:
        client = await self._get_client()
        collections = await client.get_collections()
        names = [c.name for c in collections.collections]
        if self.collection not in names:
            await client.create_collection(
                collection_name=self.collection,
                vectors_config=models.VectorParams(
                    size=self.dim,
                    distance=models.Distance.COSINE,
                ),
            )
            logger.info("Created Qdrant collection %s (dim=%d)", self.collection, self.dim)

    def _node_to_point(self, node: MemoryNode) -> models.PointStruct:
        payload = node.model_dump(exclude={"embedding"})
        return models.PointStruct(
            id=node.id,
            vector=node.embedding,
            payload=payload,
        )

    def _point_to_node(self, point) -> MemoryNode:
        payload = dict(point.payload)
        vec = point.vector if point.vector else []
        return MemoryNode(embedding=vec, **payload)

    async def upsert(self, node: MemoryNode) -> None:
        client = await self._get_client()
        await client.upsert(
            collection_name=self.collection,
            points=[self._node_to_point(node)],
        )

    async def upsert_batch(self, nodes: list[MemoryNode]) -> None:
        if not nodes:
            return
        client = await self._get_client()
        points = [self._node_to_point(n) for n in nodes]
        await client.upsert(collection_name=self.collection, points=points)

    async def search(
        self, embedding: list[float], top_k: int = 20
    ) -> list[MemoryNode]:
        client = await self._get_client()
        results = await client.query_points(
            collection_name=self.collection,
            query=embedding,
            limit=top_k,
            with_payload=True,
            with_vectors=True,
        )
        return [self._point_to_node(p) for p in results.points]

    async def get(self, node_id: str) -> MemoryNode | None:
        client = await self._get_client()
        results = await client.retrieve(
            collection_name=self.collection,
            ids=[node_id],
            with_payload=True,
            with_vectors=True,
        )
        if not results:
            return None
        return self._point_to_node(results[0])

    async def get_all(self) -> list[MemoryNode]:
        client = await self._get_client()
        records, _offset = await client.scroll(
            collection_name=self.collection,
            limit=10000,
            with_payload=True,
            with_vectors=True,
        )
        return [self._point_to_node(r) for r in records]

    async def delete(self, node_id: str) -> None:
        client = await self._get_client()
        await client.delete(
            collection_name=self.collection,
            points_selector=models.PointIdsList(points=[node_id]),
        )

    async def update_metadata(self, node_id: str, updates: dict) -> None:
        client = await self._get_client()
        await client.set_payload(
            collection_name=self.collection,
            payload=updates,
            points=[node_id],
        )
