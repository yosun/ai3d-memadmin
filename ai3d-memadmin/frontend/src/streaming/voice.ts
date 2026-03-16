/**
 * Gemini Live API voice client.
 *
 * Connects DIRECTLY from the browser to Gemini using an ephemeral token
 * obtained from the backend. Audio I/O via AudioWorklet (PCM 16kHz in, 24kHz out).
 * Tool calls are routed to the backend REST API.
 */
import { GoogleGenAI, Modality, Type, type Session, type LiveServerMessage, type FunctionResponse, type FunctionDeclaration } from '@google/genai';
import { useAtlasStore } from '../state/store';

const API_BASE = import.meta.env.VITE_API_URL || '';
const LIVE_MODEL = 'gemini-2.5-flash-native-audio-preview-12-2025';

const VOICE_INSTRUCTION = `You are the AI3D memAdmin voice assistant — a semantic memory management system.
You are speaking to an operator who is watching a live 3D visualization of an AI agent's semantic memory space.

When you speak:
- Be concise and conversational. The operator is watching the atlas, not reading.
- Refer to memory nodes by their label, never by ID.
- Describe spatial relationships naturally: "near the science cluster", "drifting toward music".
- When reporting search results, mention the top 2-3 by label and their spatial neighborhood.
- When trajectory changes happen, explain what the pattern shift means for the agent's health.

You have tools to search memory, inspect trajectories, edit nodes, get atlas stats, and ingest new memories.
Use them when the operator asks. After tool calls, summarize results conversationally.

If you detect a system alert about trajectory changes, proactively explain what's happening and suggest actions.`;

const TOOL_DECLARATIONS: FunctionDeclaration[] = [
  {
    name: 'search_memory',
    description: 'Search the semantic memory atlas for nodes matching a query',
    parameters: {
      type: Type.OBJECT,
      properties: {
        query: { type: Type.STRING, description: 'Search query text' },
        top_k: { type: Type.INTEGER, description: 'Number of results (default 10)' },
      },
      required: ['query'],
    },
  },
  {
    name: 'get_trajectory_summary',
    description: 'Get the current trajectory pattern, drift, and recent points',
    parameters: { type: Type.OBJECT, properties: {} },
  },
  {
    name: 'get_atlas_stats',
    description: 'Get atlas statistics: total nodes, landmarks, initialization status',
    parameters: { type: Type.OBJECT, properties: {} },
  },
  {
    name: 'edit_node',
    description: 'Edit a memory node: relabel, pin, unpin, annotate, hide, or delete',
    parameters: {
      type: Type.OBJECT,
      properties: {
        node_id: { type: Type.STRING, description: 'The node ID to edit' },
        action: { type: Type.STRING, description: 'One of: relabel, pin, unpin, annotate, hide, delete' },
        value: { type: Type.STRING, description: 'Value for relabel or annotate actions' },
      },
      required: ['node_id', 'action'],
    },
  },
  {
    name: 'ingest_text',
    description: 'Ingest a new text memory into the atlas',
    parameters: {
      type: Type.OBJECT,
      properties: {
        text: { type: Type.STRING, description: 'The text content to ingest' },
        source: { type: Type.STRING, description: 'Source label (default: voice)' },
      },
      required: ['text'],
    },
  },
];

let session: Session | null = null;
let micContext: AudioContext | null = null;
let playbackContext: AudioContext | null = null;
let mediaStream: MediaStream | null = null;
let scriptProcessor: ScriptProcessorNode | null = null;
let playbackQueue: Float32Array[] = [];
let isPlaying = false;

// Accumulate transcription fragments so the subtitle shows full phrases, not just the latest word.
let inputAccum = '';
let outputAccum = '';
const MAX_TRANSCRIPT_LEN = 200; // keep last N chars for subtitle display

/**
 * Execute a tool call against the backend REST API.
 */
async function executeTool(name: string, args: Record<string, unknown>): Promise<Record<string, unknown>> {
  try {
  switch (name) {
    case 'search_memory': {
      const q = encodeURIComponent(String(args.query || ''));
      const k = args.top_k || 10;
      const res = await fetch(`${API_BASE}/api/nodes/search?query=${q}&top_k=${k}`);
      const data = await res.json();
      // Summarize for voice — strip embeddings, limit results
      const results = (data.results || []).slice(0, 5).map((r: Record<string, unknown>) => ({
        label: r.label,
        similarity: r.similarity,
        cluster_id: r.cluster_id,
        pinned: r.pinned,
      }));
      return { results, total: data.results?.length || 0 };
    }
    case 'get_trajectory_summary': {
      const res = await fetch(`${API_BASE}/api/trajectories`);
      return await res.json();
    }
    case 'get_atlas_stats': {
      const res = await fetch(`${API_BASE}/api/stats`);
      return await res.json();
    }
    case 'edit_node': {
      const res = await fetch(`${API_BASE}/api/nodes/edit`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          node_id: args.node_id,
          action: args.action,
          value: args.value || '',
        }),
      });
      return await res.json();
    }
    case 'ingest_text': {
      const res = await fetch(`${API_BASE}/api/events`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          content_text: args.text,
          modality: 'text',
          source: args.source || 'voice',
        }),
      });
      return await res.json();
    }
    default:
      return { error: `Unknown tool: ${name}` };
  }
  } catch (err) {
    return { error: `Tool ${name} failed: ${err instanceof Error ? err.message : String(err)}` };
  }
}

/**
 * Play PCM audio data (24kHz mono, 16-bit LE) from Gemini response.
 */
function enqueueAudio(base64Data: string) {
  if (!playbackContext) return;
  const raw = atob(base64Data);
  const bytes = new Uint8Array(raw.length);
  for (let i = 0; i < raw.length; i++) bytes[i] = raw.charCodeAt(i);
  const int16 = new Int16Array(bytes.buffer);
  const float32 = new Float32Array(int16.length);
  for (let i = 0; i < int16.length; i++) float32[i] = int16[i] / 32768;
  playbackQueue.push(float32);
  if (!isPlaying) drainPlaybackQueue();
}

async function drainPlaybackQueue() {
  if (!playbackContext || playbackQueue.length === 0) {
    isPlaying = false;
    useAtlasStore.getState().setVoiceState('listening');
    return;
  }
  isPlaying = true;
  useAtlasStore.getState().setVoiceState('speaking');

  const chunk = playbackQueue.shift()!;
  const buffer = playbackContext.createBuffer(1, chunk.length, 24000);
  buffer.getChannelData(0).set(chunk);
  const source = playbackContext.createBufferSource();
  source.buffer = buffer;
  source.connect(playbackContext.destination);
  source.onended = () => drainPlaybackQueue();
  source.start();
}

/**
 * Handle incoming messages from the Live API session.
 */
function handleServerMessage(msg: LiveServerMessage) {
  const store = useAtlasStore.getState();

  // Tool calls
  if (msg.toolCall) {
    const calls = msg.toolCall.functionCalls || [];
    Promise.all(
      calls.map(async (fc) => {
        const result = await executeTool(fc.name || '', (fc.args || {}) as Record<string, unknown>);
        return { name: fc.name || '', id: fc.id || '', response: result as Record<string, unknown> } satisfies FunctionResponse;
      })
    ).then((responses) => {
      if (session) {
        session.sendToolResponse({ functionResponses: responses });
      }
    });
    return;
  }

  // Audio data
  if (msg.data) {
    enqueueAudio(msg.data);
  }

  // Transcriptions from serverContent
  const sc = msg.serverContent;
  if (sc) {
    if (sc.inputTranscription?.text) {
      // New user speech — clear model accumulator
      if (outputAccum) { outputAccum = ''; store.setOutputTranscript(''); }
      inputAccum += sc.inputTranscription.text;
      // Trim to last MAX_TRANSCRIPT_LEN chars (on word boundary)
      if (inputAccum.length > MAX_TRANSCRIPT_LEN) {
        const trimmed = inputAccum.slice(-MAX_TRANSCRIPT_LEN);
        const spaceIdx = trimmed.indexOf(' ');
        inputAccum = spaceIdx > 0 ? '…' + trimmed.slice(spaceIdx) : '…' + trimmed;
      }
      store.setInputTranscript(inputAccum);
    }
    if (sc.outputTranscription?.text) {
      // Model speaking — clear user accumulator
      if (inputAccum) { inputAccum = ''; store.setInputTranscript(''); }
      outputAccum += sc.outputTranscription.text;
      if (outputAccum.length > MAX_TRANSCRIPT_LEN) {
        const trimmed = outputAccum.slice(-MAX_TRANSCRIPT_LEN);
        const spaceIdx = trimmed.indexOf(' ');
        outputAccum = spaceIdx > 0 ? '…' + trimmed.slice(spaceIdx) : '…' + trimmed;
      }
      store.setOutputTranscript(outputAccum);
    }
    // Handle interruption — clear playback
    if (sc.interrupted) {
      playbackQueue = [];
      isPlaying = false;
      store.setVoiceState('listening');
    }
  }
}

/**
 * Start a voice session: get token, connect to Live API, start mic capture.
 */
export async function startVoice(): Promise<void> {
  const store = useAtlasStore.getState();
  if (store.voiceState !== 'idle' && store.voiceState !== 'error') return;

  store.setVoiceState('connecting');

  try {
    // 1. Get ephemeral token from backend
    const tokenRes = await fetch(`${API_BASE}/api/voice/token`, { method: 'POST' });
    if (!tokenRes.ok) {
      const errBody = await tokenRes.json().catch(() => ({ error: `HTTP ${tokenRes.status}` }));
      throw new Error(errBody.error || `Token request failed: ${tokenRes.status}`);
    }
    const tokenData = await tokenRes.json();
    if (tokenData.error) throw new Error(tokenData.error);

    // 2. Connect to Live API (ephemeral tokens require v1alpha)
    const client = new GoogleGenAI({ apiKey: tokenData.token, httpOptions: { apiVersion: 'v1alpha' } });
    session = await client.live.connect({
      model: LIVE_MODEL,
      config: {
        responseModalities: [Modality.AUDIO],
        systemInstruction: { parts: [{ text: VOICE_INSTRUCTION }] },
        tools: [{ functionDeclarations: TOOL_DECLARATIONS }],
        inputAudioTranscription: {},
        outputAudioTranscription: {},
      },
      callbacks: {
        onmessage: handleServerMessage,
        onclose: () => {
          store.setVoiceState('idle');
          cleanup();
        },
        onerror: () => {
          store.setVoiceState('error');
          cleanup();
        },
      },
    });

    // 3. Start audio I/O
    playbackContext = new AudioContext();  // default sample rate for quality output
    micContext = new AudioContext({ sampleRate: 16000 });
    mediaStream = await navigator.mediaDevices.getUserMedia({ audio: { sampleRate: { ideal: 16000 }, channelCount: 1, echoCancellation: true, noiseSuppression: true } });
    const source = micContext.createMediaStreamSource(mediaStream);

    // Use ScriptProcessorNode for compatibility (AudioWorklet requires HTTPS + separate file)
    scriptProcessor = micContext.createScriptProcessor(4096, 1, 1);
    scriptProcessor.onaudioprocess = (e) => {
      if (!session) return;
      const float32 = e.inputBuffer.getChannelData(0);
      // Convert float32 → int16 → base64
      const int16 = new Int16Array(float32.length);
      for (let i = 0; i < float32.length; i++) {
        const s = Math.max(-1, Math.min(1, float32[i]));
        int16[i] = s < 0 ? s * 0x8000 : s * 0x7fff;
      }
      const bytes = new Uint8Array(int16.buffer);
      let binary = '';
      for (let i = 0; i < bytes.length; i++) binary += String.fromCharCode(bytes[i]);
      const b64 = btoa(binary);
      session.sendRealtimeInput({ audio: { data: b64, mimeType: 'audio/pcm;rate=16000' } });
    };
    source.connect(scriptProcessor);
    scriptProcessor.connect(micContext.destination);

    store.setVoiceState('listening');
  } catch (err) {
    console.error('Failed to start voice:', err);
    store.setVoiceState('error');
    cleanup();
  }
}

/**
 * Stop the voice session and clean up resources.
 */
export function stopVoice(): void {
  // Signal end of audio stream so Gemini flushes any cached audio
  if (session) {
    try { session.sendRealtimeInput({ audioStreamEnd: true }); } catch { /* closing */ }
  }
  cleanup();
  inputAccum = '';
  outputAccum = '';
  useAtlasStore.getState().setVoiceState('idle');
  useAtlasStore.getState().setInputTranscript('');
  useAtlasStore.getState().setOutputTranscript('');
}

function cleanup() {
  if (scriptProcessor) {
    scriptProcessor.disconnect();
    scriptProcessor = null;
  }
  if (mediaStream) {
    mediaStream.getTracks().forEach((t) => t.stop());
    mediaStream = null;
  }
  if (micContext) {
    micContext.close().catch(() => {});
    micContext = null;
  }
  if (playbackContext) {
    playbackContext.close().catch(() => {});
    playbackContext = null;
  }
  // Null out session before closing to prevent re-entrant cleanup from onclose callback
  const s = session;
  session = null;
  if (s) {
    s.close();
  }
  playbackQueue = [];
  isPlaying = false;
}

/**
 * Inject a proactive alert into the Live API session.
 * Called when the backend sends a trajectory_alert via WebSocket.
 */
export function injectAlert(message: string): void {
  if (!session) return;
  session.sendClientContent({
    turns: [{ role: 'user', parts: [{ text: `[SYSTEM ALERT] ${message}` }] }],
    turnComplete: true,
  });
}

/**
 * Check if a voice session is active.
 */
export function isVoiceActive(): boolean {
  return session !== null;
}
