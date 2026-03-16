"""Shared Pydantic models for semantic memory events and nodes."""

from __future__ import annotations

import time
import uuid
from typing import Literal

from pydantic import BaseModel, Field


class SemanticEvent(BaseModel):
    """An incoming event to be embedded and stored."""

    id: str = Field(default_factory=lambda: uuid.uuid4().hex)
    timestamp: float = Field(default_factory=time.time)
    modality: Literal["text", "image", "audio", "video", "document", "agent"] = "text"
    content_text: str | None = None
    content_uri: str | None = None  # GCS / data URI for binary
    metadata: dict = Field(default_factory=dict)
    source: str = "user"


class MemoryNode(BaseModel):
    """A node in the semantic atlas – stored in vector DB + projected into 3D."""

    id: str
    embedding: list[float]
    position_3d: list[float] = Field(default_factory=lambda: [0.0, 0.0, 0.0])
    label: str = ""
    modality: str = "text"
    cluster_id: int = -1
    pinned: bool = False
    hidden: bool = False
    annotations: list[str] = Field(default_factory=list)
    timestamp: float = 0.0
    metadata: dict = Field(default_factory=dict)


class NodeEdit(BaseModel):
    """An edit command for a node."""

    node_id: str
    action: Literal["relabel", "merge", "pin", "unpin", "annotate", "hide", "delete"]
    value: str | None = None
    merge_target_id: str | None = None


class TrajectoryPoint(BaseModel):
    """A single point in a semantic trajectory."""

    node_id: str
    position_3d: list[float]
    timestamp: float
    modality: str


class TrajectorySegment(BaseModel):
    """A detected trajectory segment with semantic characterization."""

    id: str = Field(default_factory=lambda: uuid.uuid4().hex)
    points: list[TrajectoryPoint] = Field(default_factory=list)
    pattern: Literal[
        "stabilizing", "exploring", "revisiting", "modality_transition"
    ] = "exploring"
    drift_magnitude: float = 0.0


class AtlasSnapshot(BaseModel):
    """Full atlas state broadcast to frontend."""

    nodes: list[MemoryNode]
    trajectories: list[TrajectorySegment]
    landmarks: list[MemoryNode]
    timestamp: float = Field(default_factory=time.time)
