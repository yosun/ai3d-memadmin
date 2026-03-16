"""WebSocket hub for broadcasting atlas updates to connected frontends."""

from __future__ import annotations

import asyncio
import json
import logging
from typing import Any

from fastapi import WebSocket

logger = logging.getLogger(__name__)


class WebSocketHub:
    """Manages WebSocket connections and broadcasts atlas updates."""

    def __init__(self):
        self._connections: set[WebSocket] = set()
        self._lock = asyncio.Lock()
        self._was_empty = True  # True when no clients have been connected

    async def connect(self, ws: WebSocket) -> bool:
        """Accept a WebSocket connection. Returns True if this is the first client after idle."""
        await ws.accept()
        async with self._lock:
            first_after_idle = self._was_empty
            self._connections.add(ws)
            self._was_empty = False
        logger.info("WS client connected (%d total, first_after_idle=%s)", len(self._connections), first_after_idle)
        return first_after_idle

    async def disconnect(self, ws: WebSocket) -> None:
        async with self._lock:
            self._connections.discard(ws)
            if not self._connections:
                self._was_empty = True
        logger.info("WS client disconnected (%d total)", len(self._connections))

    async def broadcast(self, message: dict[str, Any]) -> None:
        """Send a JSON message to all connected clients."""
        if not self._connections:
            return

        data = json.dumps(message, default=str)
        async with self._lock:
            dead: list[WebSocket] = []
            for ws in self._connections:
                try:
                    await ws.send_text(data)
                except Exception:
                    dead.append(ws)
            for ws in dead:
                self._connections.discard(ws)

    async def broadcast_node_update(self, node_data: dict) -> None:
        await self.broadcast({"type": "node_update", "payload": node_data})

    async def broadcast_trajectory_update(self, trajectory_data: dict) -> None:
        await self.broadcast({"type": "trajectory_update", "payload": trajectory_data})

    async def broadcast_atlas_snapshot(self, snapshot_data: dict) -> None:
        await self.broadcast({"type": "atlas_snapshot", "payload": snapshot_data})

    async def broadcast_node_edit(self, edit_data: dict) -> None:
        await self.broadcast({"type": "node_edit", "payload": edit_data})

    @property
    def client_count(self) -> int:
        return len(self._connections)


# Singleton
hub = WebSocketHub()
