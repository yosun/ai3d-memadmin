/**
 * WebSocket client for realtime atlas streaming.
 * Reconnects with exponential backoff for venue WiFi resilience.
 */
import { useAtlasStore } from '../state/store';

let ws: WebSocket | null = null;
let reconnectTimer: ReturnType<typeof setTimeout> | null = null;
let reconnectDelay = 500; // start fast, back off
const MAX_RECONNECT_DELAY = 8000;

const WS_URL =
  import.meta.env.VITE_WS_URL ||
  `${window.location.protocol === 'https:' ? 'wss:' : 'ws:'}//${window.location.host}/ws`;

export function connectWebSocket(): void {
  if (ws && (ws.readyState === WebSocket.OPEN || ws.readyState === WebSocket.CONNECTING)) {
    return;
  }

  const store = useAtlasStore.getState();
  ws = new WebSocket(WS_URL);

  ws.onopen = () => {
    store.setConnected(true);
    reconnectDelay = 500; // reset on success
    if (reconnectTimer) {
      clearTimeout(reconnectTimer);
      reconnectTimer = null;
    }
  };

  ws.onclose = () => {
    store.setConnected(false);
    ws = null;
    // Reconnect with exponential backoff
    reconnectTimer = setTimeout(connectWebSocket, reconnectDelay);
    reconnectDelay = Math.min(reconnectDelay * 2, MAX_RECONNECT_DELAY);
  };

  ws.onerror = () => {
    ws?.close();
  };

  ws.onmessage = (event) => {
    try {
      const msg = JSON.parse(event.data);
      handleMessage(msg);
    } catch {
      // ignore malformed messages
    }
  };
}

export function disconnectWebSocket(): void {
  if (reconnectTimer) {
    clearTimeout(reconnectTimer);
    reconnectTimer = null;
  }
  if (ws) {
    ws.onclose = null; // prevent reconnect
    ws.close();
    ws = null;
  }
}

export function sendWsMessage(msg: Record<string, unknown>): void {
  if (ws && ws.readyState === WebSocket.OPEN) {
    ws.send(JSON.stringify(msg));
  }
}

function handleMessage(msg: { type: string; payload?: unknown }): void {
  const store = useAtlasStore.getState();

  switch (msg.type) {
    case 'atlas_snapshot': {
      const p = msg.payload as {
        nodes: Array<Record<string, unknown>>;
        landmarks: Array<Record<string, unknown>>;
        trajectories: Array<Record<string, unknown>>;
        active_trajectory: Record<string, unknown>;
        edges: Array<Record<string, unknown>>;
        cluster_summaries: Record<number, string[]>;
      };
      if (p.nodes) store.setNodes(p.nodes as never);
      if (p.landmarks) store.setLandmarks(p.landmarks as never);
      if (p.trajectories) store.setTrajectories(p.trajectories as never);
      if (p.active_trajectory) store.setActiveTrajectory(p.active_trajectory as never);
      if (p.edges) store.setSimilarityEdges(p.edges as never);
      if (p.cluster_summaries) store.setClusterSummaries(p.cluster_summaries as never);
      break;
    }
    case 'node_update': {
      const node = msg.payload as { id: string };
      const isNew = !store.nodes.has(node.id);
      store.addOrUpdateNode(msg.payload as never);
      // Auto-select & zoom to genuinely new nodes
      if (isNew && node.id) {
        store.selectNode(node.id);
      }
      break;
    }
    case 'trajectory_update': {
      store.addTrajectorySegment(msg.payload as never);
      break;
    }
    case 'node_edit': {
      store.applyNodeEdit(msg.payload as never);
      break;
    }
    case 'active_trajectory': {
      store.setActiveTrajectory(msg.payload as never);
      break;
    }
    case 'edit_result': {
      // Acknowledgement from server — node_edit broadcast already applied the state change
      break;
    }
    case 'atlas_init': {
      // Atlas just initialized — nodes array at top level (not in payload)
      const initNodes = (msg as Record<string, unknown>).nodes as
        | Array<Record<string, unknown>>
        | undefined;
      if (initNodes) {
        initNodes.forEach((n) => store.addOrUpdateNode(n as never));
      }
      break;
    }
    case 'heartbeat':
      break;
    case 'trajectory_alert': {
      const alert = msg.payload as { message: string };
      if (alert?.message) {
        store.setPendingVoiceAlert(alert.message);
      }
      break;
    }
  }
}
