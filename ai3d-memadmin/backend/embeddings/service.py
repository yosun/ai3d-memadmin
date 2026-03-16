"""Gemini Embedding 2 client for multimodal embeddings."""

from __future__ import annotations

import logging
from typing import Sequence

from google import genai
from google.genai import types

from backend.config import settings

logger = logging.getLogger(__name__)


class EmbeddingService:
    """Wraps the Gemini Embedding API for multimodal embedding."""

    def __init__(self, model: str | None = None):
        self.model = model or settings.embedding_model
        if settings.google_genai_use_vertexai:
            self._client = genai.Client(
                vertexai=True,
                project=settings.google_cloud_project,
                location=settings.google_cloud_location,
            )
        else:
            self._client = genai.Client()

    async def embed_text(self, text: str) -> list[float]:
        """Embed a single text string."""
        response = await self._client.aio.models.embed_content(
            model=self.model,
            contents=text,
        )
        return list(response.embeddings[0].values)

    async def embed_texts(self, texts: Sequence[str]) -> list[list[float]]:
        """Embed multiple texts, one embedding per text.

        Gemini's embed_content accepts a list of strings as separate Contents
        and returns one ContentEmbedding per item. We verify the count matches
        and fall back to sequential calls when it doesn't (e.g. SDK version skew).
        """
        text_list = list(texts)
        if not text_list:
            return []
        response = await self._client.aio.models.embed_content(
            model=self.model,
            contents=text_list,
        )
        embeddings = [list(e.values) for e in response.embeddings]
        if len(embeddings) == len(text_list):
            return embeddings
        # Fallback: embed one at a time to guarantee 1-to-1 mapping
        logger.warning(
            "embed_texts: expected %d embeddings, got %d — falling back to sequential",
            len(text_list),
            len(embeddings),
        )
        results = []
        for t in text_list:
            results.append(await self.embed_text(t))
        return results

    async def embed_image(self, image_bytes: bytes, mime_type: str = "image/png") -> list[float]:
        """Embed an image from raw bytes."""
        response = await self._client.aio.models.embed_content(
            model=self.model,
            contents=types.Part.from_bytes(data=image_bytes, mime_type=mime_type),
        )
        return list(response.embeddings[0].values)

    async def embed_multimodal(
        self,
        text: str | None = None,
        image_bytes: bytes | None = None,
        mime_type: str = "image/png",
    ) -> list[float]:
        """Embed multimodal content (text + optional image)."""
        contents: list = []
        if text:
            contents.append(text)
        if image_bytes:
            contents.append(
                types.Part.from_bytes(data=image_bytes, mime_type=mime_type)
            )
        if not contents:
            raise ValueError("At least one of text or image_bytes must be provided")

        response = await self._client.aio.models.embed_content(
            model=self.model,
            contents=contents,
        )
        return list(response.embeddings[0].values)


# Module-level singleton
_service: EmbeddingService | None = None


def get_embedding_service() -> EmbeddingService:
    global _service
    if _service is None:
        _service = EmbeddingService()
    return _service
