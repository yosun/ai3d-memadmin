"""Semantic trajectory tracker.

Detects patterns in embedding movements over time:
- stabilization / convergence: successive embeddings cluster tightly
- wandering / exploration: large jumps in embedding space
- revisiting: returning near a previously visited region
- modality transitions: switching between text, image, audio, etc.
"""

from __future__ import annotations

import logging
import uuid
from collections import deque
from typing import Literal

import numpy as np

from backend.models import TrajectoryPoint, TrajectorySegment

logger = logging.getLogger(__name__)

PatternType = Literal["stabilizing", "exploring", "revisiting", "modality_transition"]

# Thresholds (L2 distance over PCA-projected 3D positions)
# Calibrated against Gemini Embedding projected via landmark-PCA to [-1,1]³:
#   - 5 same-subtopic ML memories: avg step ≈ 0.08–0.25
#   - diverse cross-domain memories: avg step ≈ 0.30–0.80
STABILIZE_THRESHOLD = 0.45
EXPLORE_THRESHOLD = 0.65
REVISIT_RADIUS = 0.12
SEGMENT_MIN_POINTS = 3


class TrajectoryTracker:
    """Accumulates trajectory points and classifies movement patterns."""

    def __init__(self, history_len: int = 500):
        self._points: deque[TrajectoryPoint] = deque(maxlen=history_len)
        self._segments: list[TrajectorySegment] = []
        self._current_segment_points: list[TrajectoryPoint] = []
        self._current_pattern: PatternType = "exploring"

    def reset(self) -> None:
        """Clear all trajectory state for a fresh demo run."""
        self._points.clear()
        self._segments.clear()
        self._current_segment_points.clear()
        self._current_pattern = "exploring"

    @property
    def points(self) -> list[TrajectoryPoint]:
        return list(self._points)

    @property
    def segments(self) -> list[TrajectorySegment]:
        return list(self._segments)

    def add_point(self, point: TrajectoryPoint) -> TrajectorySegment | None:
        """Add a trajectory point and return a completed segment if pattern changed."""
        self._points.append(point)
        self._current_segment_points.append(point)

        if len(self._points) < 2:
            return None

        pattern = self._classify_recent()

        if pattern != self._current_pattern and len(self._current_segment_points) >= SEGMENT_MIN_POINTS:
            # Finalize current segment
            seg = TrajectorySegment(
                id=uuid.uuid4().hex,
                points=self._current_segment_points[:-1],  # last point starts new segment
                pattern=self._current_pattern,
                drift_magnitude=self._compute_drift(self._current_segment_points[:-1]),
            )
            self._segments.append(seg)
            self._current_segment_points = [point]
            self._current_pattern = pattern
            return seg

        self._current_pattern = pattern
        return None

    def get_active_segment(self) -> TrajectorySegment:
        """Return the in-progress segment."""
        return TrajectorySegment(
            id="active",
            points=self._current_segment_points,
            pattern=self._current_pattern,
            drift_magnitude=self._compute_drift(self._current_segment_points),
        )

    def get_recent_trajectory(self, n: int = 50) -> list[TrajectoryPoint]:
        """Return the last n trajectory points."""
        pts = list(self._points)
        return pts[-n:]

    def _classify_recent(self, window: int = 5) -> PatternType:
        """Classify the pattern of the most recent points."""
        recent = list(self._points)[-window:]
        if len(recent) < 2:
            return "exploring"

        # Check modality transition: require 2+ consecutive points in a
        # new modality that wasn't present earlier — a genuine shift, not
        # just one stray point of a different type.
        modalities = [p.modality for p in recent]
        if len(set(modalities)) > 1 and len(modalities) >= 3:
            latest = modalities[-1]
            if modalities[-2] == latest:
                earlier_mods = set(modalities[:-2])
                if earlier_mods and latest not in earlier_mods:
                    return "modality_transition"

        # Compute pairwise distances between successive points
        positions = np.array([p.position_3d for p in recent])
        deltas = np.diff(positions, axis=0)
        step_dists = np.linalg.norm(deltas, axis=1)
        avg_step = float(step_dists.mean())

        # Stabilizing takes priority — if the window is tight, that IS the
        # dominant signal regardless of proximity to older points.
        if avg_step < STABILIZE_THRESHOLD:
            return "stabilizing"

        # Check revisiting: is the latest point near any much older point?
        if len(self._points) > window * 2:
            older = list(self._points)[: -window]
            latest_pos = np.array(recent[-1].position_3d)
            for p in older[-50:]:
                d = float(np.linalg.norm(latest_pos - np.array(p.position_3d)))
                if d < REVISIT_RADIUS:
                    return "revisiting"

        if avg_step > EXPLORE_THRESHOLD:
            return "exploring"

        return "exploring"

    @staticmethod
    def _compute_drift(points: list[TrajectoryPoint]) -> float:
        if len(points) < 2:
            return 0.0
        positions = np.array([p.position_3d for p in points])
        total = float(np.linalg.norm(positions[-1] - positions[0]))
        return total
