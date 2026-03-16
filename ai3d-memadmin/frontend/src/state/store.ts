/**
 * Zustand store for atlas state management.
 */
import { create } from 'zustand';

export interface MemoryNode {
  id: string;
  position_3d: [number, number, number];
  label: string;
  modality: string;
  cluster_id: number;
  pinned: boolean;
  hidden: boolean;
  annotations: string[];
  timestamp: number;
  metadata: Record<string, unknown>;
}

export interface TrajectoryPoint {
  node_id: string;
  position_3d: [number, number, number];
  timestamp: number;
  modality: string;
}

export interface TrajectorySegment {
  id: string;
  points: TrajectoryPoint[];
  pattern: 'stabilizing' | 'exploring' | 'revisiting' | 'modality_transition';
  drift_magnitude: number;
}

export interface SimilarityEdge {
  source: string;
  target: string;
  similarity: number;
}

export type VoiceState = 'idle' | 'connecting' | 'listening' | 'speaking' | 'error';

interface AtlasState {
  nodes: Map<string, MemoryNode>;
  landmarks: MemoryNode[];
  trajectorySegments: TrajectorySegment[];
  activeTrajectory: TrajectorySegment | null;
  similarityEdges: SimilarityEdge[];
  clusterSummaries: Record<number, string[]>;
  selectedNodeId: string | null;
  connected: boolean;
  stats: {
    totalNodes: number;
    landmarkCount: number;
    atlasInitialized: boolean;
    wsClients: number;
  };

  // Camera focus
  focusVersion: number;     // incremented to trigger camera focus animation

  // Voice
  voiceState: VoiceState;
  pendingVoiceAlert: string | null;
  inputTranscript: string;
  outputTranscript: string;

  // Timeline
  timelineCursor: number;   // 0–1 normalized position
  timelinePlaying: boolean;
  timelineSpeed: number;    // multiplier (1 = realtime pace)

  // Actions
  setNodes: (nodes: MemoryNode[]) => void;
  addOrUpdateNode: (node: MemoryNode) => void;
  removeNode: (id: string) => void;
  setLandmarks: (landmarks: MemoryNode[]) => void;
  setTrajectories: (segments: TrajectorySegment[]) => void;
  setActiveTrajectory: (segment: TrajectorySegment) => void;
  addTrajectorySegment: (segment: TrajectorySegment) => void;
  setSimilarityEdges: (edges: SimilarityEdge[]) => void;
  setClusterSummaries: (summaries: Record<number, string[]>) => void;
  selectNode: (id: string | null, focus?: boolean) => void;
  setConnected: (connected: boolean) => void;
  setStats: (stats: Partial<AtlasState['stats']>) => void;
  applyNodeEdit: (edit: { action: string; node_id: string; value?: string }) => void;
  setTimelineCursor: (t: number) => void;
  setTimelinePlaying: (playing: boolean) => void;
  setTimelineSpeed: (speed: number) => void;
  setVoiceState: (state: VoiceState) => void;
  setPendingVoiceAlert: (alert: string | null) => void;
  setInputTranscript: (text: string) => void;
  setOutputTranscript: (text: string) => void;
}

export const useAtlasStore = create<AtlasState>((set, get) => ({
  nodes: new Map(),
  landmarks: [],
  trajectorySegments: [],
  activeTrajectory: null,
  similarityEdges: [],
  clusterSummaries: {},
  selectedNodeId: null,
  focusVersion: 0,
  connected: false,
  voiceState: 'idle',
  pendingVoiceAlert: null,
  inputTranscript: '',
  outputTranscript: '',
  timelineCursor: 1,
  timelinePlaying: false,
  timelineSpeed: 1,
  stats: {
    totalNodes: 0,
    landmarkCount: 0,
    atlasInitialized: false,
    wsClients: 0,
  },

  setNodes: (nodes) => {
    const map = new Map<string, MemoryNode>();
    nodes.forEach((n) => map.set(n.id, n));
    set({ nodes: map });
  },

  addOrUpdateNode: (node) => {
    set((state) => {
      const next = new Map(state.nodes);
      next.set(node.id, node);
      return { nodes: next };
    });
  },

  removeNode: (id) => {
    set((state) => {
      const next = new Map(state.nodes);
      next.delete(id);
      return { nodes: next, selectedNodeId: state.selectedNodeId === id ? null : state.selectedNodeId };
    });
  },

  setLandmarks: (landmarks) => set({ landmarks }),

  setTrajectories: (segments) => set({ trajectorySegments: segments }),

  setActiveTrajectory: (segment) => set({ activeTrajectory: segment }),

  setSimilarityEdges: (edges) => set({ similarityEdges: edges }),

  setClusterSummaries: (summaries) => set({ clusterSummaries: summaries }),

  addTrajectorySegment: (segment) => {
    set((state) => ({
      trajectorySegments: [...state.trajectorySegments.slice(-19), segment],
    }));
  },

  selectNode: (id, focus = true) => set((state) => ({
    selectedNodeId: id,
    focusVersion: focus && id ? state.focusVersion + 1 : state.focusVersion,
  })),

  setConnected: (connected) => set({ connected }),

  setTimelineCursor: (t) => set({ timelineCursor: Math.max(0, Math.min(1, t)) }),
  setTimelinePlaying: (playing) => set({ timelinePlaying: playing }),
  setTimelineSpeed: (speed) => set({ timelineSpeed: speed }),

  setStats: (stats) => set((state) => ({ stats: { ...state.stats, ...stats } })),

  applyNodeEdit: (edit) => {
    set((state) => {
      if (edit.action === 'delete') {
        const next = new Map(state.nodes);
        next.delete(edit.node_id);
        return { nodes: next };
      }
      const node = state.nodes.get(edit.node_id);
      if (!node) return state;
      const updated = { ...node };
      switch (edit.action) {
        case 'relabel':
          updated.label = edit.value || '';
          break;
        case 'pin':
          updated.pinned = true;
          break;
        case 'unpin':
          updated.pinned = false;
          break;
        case 'annotate':
          updated.annotations = [...updated.annotations, edit.value || ''];
          break;
        case 'hide':
          updated.hidden = true;
          break;
      }
      const next = new Map(state.nodes);
      next.set(edit.node_id, updated);
      return { nodes: next };
    });
  },

  setVoiceState: (voiceState) => set({ voiceState }),
  setPendingVoiceAlert: (pendingVoiceAlert) => set({ pendingVoiceAlert }),
  setInputTranscript: (inputTranscript) => set({ inputTranscript }),
  setOutputTranscript: (outputTranscript) => set({ outputTranscript }),
}));
