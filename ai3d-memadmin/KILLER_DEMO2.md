# AI3D memAdmin — Enterprise Keynote Demo v2

### Gemini Live Agent Challenge — Live Agents Category
### Gemini Live API + ADK + Voice-Driven Semantic Memory Administration

> **Format:** 3-minute live product demonstration with narration.
> **Audience:** Hackathon judges, enterprise AI leaders, CTO-level technical audience.
> **Deployment:** Live on Google Cloud Run.
> **Core thesis:** AI agents fail silently. Their memory degrades, fixates, and drifts — and *nobody can see it happening*. Until now.

---

## TABLE OF CONTENTS

1. [Pre-Show Technical Checklist](#pre-show-technical-checklist)
2. [Act 1 — The Problem Nobody Sees (0:00–0:20)](#act-1--the-problem-nobody-sees-000020)
3. [Act 2 — See the Invisible (0:20–0:55)](#act-2--see-the-invisible-020055)
4. [Act 3 — Break It, Watch It Break (0:55–1:40)](#act-3--break-it-watch-it-break-055140)
5. [Act 4 — Voice: The Agent Speaks (1:40–2:30)](#act-4--voice-the-agent-speaks-140230)
6. [Act 5 — The Complete Loop (2:30–3:00)](#act-5--the-complete-loop-230300)
7. [Architecture Deep Dive](#architecture-deep-dive)
8. [Feature Matrix](#complete-feature-matrix)
9. [Technical Proof Points](#technical-proof-points)
10. [Enterprise Value Proposition](#enterprise-value-proposition)
11. [Competitive Landscape](#competitive-landscape)
12. [The Thought Delta](#the-thought-delta)

---

## PRE-SHOW TECHNICAL CHECKLIST

### Environment
- [ ] Chrome 120+ (mic permission pre-granted for deploy URL)
- [ ] Speakers or headphones connected (Live API audio output)
- [ ] Stable internet (WebSocket + Live API streaming)
- [ ] Screen resolution 1920x1080 or higher (atlas renders at full viewport)

### Application State
- [ ] Open deployed URL — verify green "Connected" dot in StatusHUD
- [ ] Click **"⚠ Drifted"** — verify 20 drifted nodes load (tight single cluster)
- [ ] Pre-test voice: click mic → say "hello" → hear Atlas respond → click mic to stop
- [ ] Pre-test **"▶ Demo"** — verify 25 diverse nodes replace the drifted set
- [ ] Pre-test **"↻ Reset"** — verify atlas clears to empty
- [ ] Click **"⚠ Drifted"** one last time to stage the opening shot
- [ ] Timeline scrubber at 100% (rightmost position)
- [ ] Agent Chat panel collapsed (just the "Agent" button visible)

### Backup Plan
- [ ] Screen recording of successful run (if live demo fails)
- [ ] `GOOGLE_API_KEY` verified in Cloud Run env vars
- [ ] Second browser tab ready at same URL

---

## ACT 1 — THE PROBLEM NOBODY SEES (0:00 – 0:20)

### The Broken Atlas (0:00 – 0:10)

*Drifted atlas pre-loaded on screen — 20 nodes collapsed into a single
tight cluster. The visual is unmistakable: this agent is stuck.*

> "Welcome to AI3D memAdmin — LIVE Edition.
> What you're looking at is an AI agent's memory —
> 20 memories, and they've collapsed into *one cluster*.
> This agent forgot everything except ML optimization.
> It fixated. It drifted. And until now — nobody could see it."

### Load Healthy Data (0:10 – 0:20)

*Click **"▶ Demo"** — 25 diverse memories replace the drifted set.
Clusters bloom across 3D space. The contrast is instant.*

> "Now — 25 diverse memories. Science, music, philosophy, cooking.
> Position *is* meaning — every sphere placed by 3,072-dimensional
> embeddings projected into 3D. Clusters are emergent.
> This is what healthy agent memory looks like."

---

## ACT 2 — SEE THE INVISIBLE (0:20 – 0:55)

### Trajectory as Diagnostic Signal (0:20 – 0:30)

Point at the **Trajectory HUD** (bottom center). It reads **EXPLORING** with high drift.

> "The trajectory indicator — the agent's cognitive vital sign.
> EXPLORING means broad, healthy retrieval.
> STABILIZING means it's fixating on one topic.
> REVISITING means it's looping back.
> MODALITY SHIFT means it jumped input types.
> Right now: EXPLORING. Healthy."

### Live Injection + Search (0:30 – 0:45)

Type into the **Event Input**: `Using transformer attention heads to model protein folding`

*Node materializes, spring-animating from the previous trajectory point.
Similarity edges connect to related nodes.*

> "New memory — lands between ML and biochemistry. Position *is* meaning."

Toggle to **Search** mode. Type: `music theory`

*Results appear with similarity percentages. Click one — NodeInspector opens.*

> "Semantic search. Click a result — relabel, annotate, pin, hide, or delete.
> Direct manipulation of the agent's memory."

### Annotations (0:45 – 0:55)

In the **Node Inspector**, type: `review: fixation risk` → click **Annotate**.

> "Annotations are queryable and *behavioral*. Keywords like 'review' or
> 'deprioritize' automatically suppress those nodes in future search results.
> The agent's retrieval changes *immediately* — no retraining."

---

## ACT 3 — BREAK IT, WATCH IT BREAK (0:55 – 1:40)

### Induce Fixation (0:55 – 1:15)

> "Most dangerous production failure: **topic fixation**.
> In logs, it looks normal. Watch what it looks like *spatially*."

Switch Event Input to **Inject** mode. Rapidly inject 5 ML-focused memories:

1. `Gradient descent optimization for neural networks`
2. `Learning rate scheduling and warm-up strategies`
3. `Batch normalization and training stability`
4. `Backpropagation through computational graphs`
5. `Dropout regularization and overfitting prevention`

*Nodes pile into the same tight region. Trajectory HUD: EXPLORING → STABILIZING.
Convergence sphere appears.*

> "Five memories, same topic. Trajectory collapsed to STABILIZING.
> The convergence sphere shows *where* the agent is fixating.
> Three-second diagnosis."

### Ask the Agent (1:15 – 1:30)

Expand the **Agent Chat**. Type:

> `Trajectory went STABILIZING. What's happening?`

ADK agent calls `get_trajectory_summary` + `search_memory`, responds with
**clickable [[node:UUID|label]] citations**:

> *"Last 5 memories cluster tightly in ML/optimization. Recommend annotating
> with 'review: fixation' to deprioritize, or injecting cross-domain memory."*

*Click a citation — camera zooms to that node.*

> "The agent diagnosed itself — read its own trajectory, searched its own
> memory, prescribed a fix with clickable citations."

### The Punchline (1:30 – 1:40)

> "Self-aware diagnostics. An AI agent that detects its own fixation
> and tells the operator how to fix it."

---

## ACT 4 — VOICE: THE AGENT SPEAKS (1:40 – 2:30)

### Activate Voice (1:40 – 1:45)

Click the **mic button** (bottom-right).
cyan "Voice" → amber "Connecting…" → green "Listening".

> "Gemini Live API. The agent *speaks*."

### Voice-Driven Search (1:45 – 1:55)

**Say aloud:** *"Search for anything about music"*

`search_memory` executes. **SubtitleBar** shows live transcription —
"You:" in cyan, "Atlas:" in purple.

> *"I found 2 nodes in the music region: 'Jazz improvisation' and
> 'Bach fugues and counterpoint'."*

> "Voice search, live transcription, both directions."

### Voice-Driven Fix (1:55 – 2:10)

**Say aloud:** *"Ingest a new memory: Comparing Renaissance painting with modern generative art"*

`ingest_text` executes. Node materializes far from ML cluster.
Trajectory: **EXPLORING**. Convergence sphere disappears.

> "One cross-domain memory by voice. Fixation broken.
> Trajectory recovers to EXPLORING."

### Proactive Alert (2:10 – 2:25)

`trajectory_alert` fires via WebSocket.
**Voice speaks automatically — unprompted:**

> *"Alert — trajectory shifted back to exploring.
> The cross-domain memory broke the fixation."*

> "Nobody asked it to speak. The agent *proactively* narrated the shift.
> A monitoring system with a voice."

### Voice Summary (2:25 – 2:30)

**Say aloud:** *"Quick atlas health check"*

> "Full system health — by voice, five seconds."

---

## ACT 5 — THE COMPLETE LOOP (2:30 – 3:00)

### Timeline Replay (2:30 – 2:45)

Click mic to stop voice. Grab the **timeline scrubber**. Drag left —
atlas empties. Slowly drag right.

*Nodes appear one by one. Fixation forms in slow-motion. Fix lands.*

> "Timeline replay. Watch the fixation form. Watch the fix land.
> The incident report writes itself."

### The Close (2:45 – 3:00)

*Open the **Math Tutorial** panel briefly — KaTeX notation visible. Close it.
Orbit the atlas.*

> "Every algorithm documented in LaTeX. Nothing is a black box.
>
> **Detect** — trajectory pattern shifts in real time.
> **Diagnose** — the agent reads its own memory graph.
> **Fix** — annotate, inject, rebalance — no retraining.
> **Verify** — trajectory recovers.
> **Replay** — timeline reconstructs any incident.
> **Narrate** — the voice monitors and speaks, unprompted.
>
> This is the admin panel for AI memory.
> It sees what logs can't. It speaks what dashboards won't.
> And the agent inside it diagnoses itself."

*Final orbit. Let the atlas speak for itself.*

---

## ARCHITECTURE DEEP DIVE

### System Architecture

```
BROWSER (React 18 + React Three Fiber)
├── 3D ATLAS VIEWPORT (Three.js)
│   ├── SemanticNodes (sphere geometry + labels)
│   ├── SimilarityEdges (core + glow tubes)
│   ├── ClusterHulls (convex hull volumes)
│   ├── TrajectoryPaths (dashed, pattern-colored)
│   ├── StabilizingIndicator (pulse + torus ring)
│   └── Bloom + Vignette post-processing
│
├── HUD PANELS
│   ├── StatusHUD (top-left: nodes, landmarks, connection)
│   ├── NodeInspector (right: relabel/annotate/pin/hide/delete)
│   ├── TrajectoryHUD (bottom: pattern + drift + segments)
│   ├── EventInput (bottom-left: inject/search + file upload)
│   ├── AgentChat (bottom-right: ADK agent + citations)
│   ├── TimelineScrubber (bottom: play/scrub/speed)
│   ├── MathTutorial (expandable: 6 KaTeX sections)
│   ├── VoiceMic (floating: 5-state Live API toggle)
│   └── SubtitleBar (bottom-center: live transcription)
│
├── VOICE PIPELINE
│   ├── Mic → ScriptProcessorNode (16kHz) → PCM → Base64
│   ├── → Gemini Live API (WebSocket, direct)
│   │   ├── Audio output (24kHz) → PlaybackContext → Speaker
│   │   ├── Tool calls → executeTool() → Backend REST
│   │   └── Transcriptions → SubtitleBar
│   └── WebSocket trajectory_alert → sendClientContent → proactive narration
│
└── STATE: Zustand reactive store → all components

            │                              │
            │ Ephemeral Token              │ REST + WebSocket
            ▼                              ▼

/api/voice/token                    FASTAPI BACKEND
(google-genai SDK                   ├── Semantic Pipeline
 v1alpha, vertexai=False)           │   ├── Embed (Gemini Embedding 2)
                                    │   ├── Project (Landmark Atlas PCA)
                                    │   ├── Cluster (k-means)
                                    │   ├── Store (Vertex AI / Qdrant)
                                    │   ├── Track (Trajectory 5-pt window)
                                    │   └── Broadcast (WebSocket hub)
                                    │
                                    ├── ADK Agent (Gemini 2.5 Flash)
                                    │   ├── search_memory
                                    │   ├── get_trajectory_summary
                                    │   ├── get_atlas_stats
                                    │   ├── edit_node (relabel/pin/annotate/hide/delete)
                                    │   ├── ingest_text
                                    │   ├── search_by_annotation
                                    │   └── ingest_image
                                    │
                                    └── REST Endpoints
                                        ├── POST /api/events (+ batch/upload)
                                        ├── GET  /api/nodes/search
                                        ├── POST /api/nodes/edit
                                        ├── GET  /api/trajectories
                                        ├── GET  /api/stats
                                        ├── GET  /api/atlas/snapshot
                                        ├── POST /api/agent/chat
                                        ├── POST /api/voice/token
                                        ├── POST /api/demo/seed
                                        └── WS   /ws
```

### Voice Pipeline Detail

```
User speaks → ScriptProcessorNode (AudioContext 16kHz)
  → Float32 → Int16 PCM → Base64 encode
  → session.sendRealtimeInput({audio: {data, mimeType: 'audio/pcm;rate=16000'}})
  → GEMINI LIVE API (WebSocket, direct connection)
      Model: gemini-2.5-flash-native-audio-preview

  ← Audio output (24kHz): Base64 → Int16 → Float32 → AudioBufferSourceNode → Speaker
  ← Tool calls: executeTool() → fetch(/api/...) → sendToolResponse()
  ← Transcriptions: inputTranscription → "You" subtitle, outputTranscription → "Atlas" subtitle
  ← Interrupts: serverContent.interrupted → clear playback queue

Proactive alerts:
  Backend trajectory_alert (WebSocket) → browser
  → sendClientContent({turns:[{role:'user', parts:[{text:'[ALERT]...'}]}], turnComplete:true})
  → model speaks about the alert without user prompting
```

### Landmark Atlas Algorithm

```
Initialize (first 4+ embeddings):
  1. Compute PCA on 3072D embeddings → 3 principal components
  2. Select landmark points (first batch, well-spaced)
  3. Store landmark positions in 3D

Project new embedding:
  1. Find k nearest landmarks by cosine similarity
  2. Compute barycentric weights from similarities
  3. Interpolate 3D position = Sum(weight_i x landmark_position_i)
  4. Result: stable, non-jittery projection that preserves topology
```

### Key Design Decisions

| Decision | Rationale | Alternative Rejected |
|---|---|---|
| Client-direct audio via ephemeral tokens | Zero backend relay latency — voice feels sub-second | Server relay (adds 200ms+ RTT) |
| Dual AudioContext (16kHz mic, default playback) | Correct sample rates for Gemini I/O | Single context (garbled audio) |
| REST tool execution for voice | Live API tools bypass ADK ToolContext | ADK pipeline (incompatible) |
| sendClientContent + turnComplete for alerts | Model speaks proactively about trajectory changes | sendRealtimeInput (user input, not context) |
| ScriptProcessorNode for mic capture | Works on HTTP localhost for dev | AudioWorklet (requires HTTPS + separate file) |
| Landmark PCA (not full PCA recompute) | New nodes project stably without moving existing nodes | t-SNE/UMAP (non-deterministic, jitters) |
| Event-time timeline (not wall-clock) | Equal spacing makes fixation patterns visually obvious | Wall-clock (gaps compress patterns) |
| vertexai=False on token client | Ephemeral tokens only work with AI Studio API | Default client (picks up Vertex AI env var) |
| Node entry animation from trajectory | Shows where the memory came from semantically | Pop-in (no motion context) |
| Annotation deprioritization keywords | Operator flags have automatic downstream search impact | Pure labels (no behavioral effect) |

---

## COMPLETE FEATURE MATRIX

### Visualization Layer

| Feature | Implementation | What It Shows |
|---|---|---|
| Semantic Nodes | meshStandardMaterial spheres, cluster-colored, 12-color palette | Each memory as a positioned sphere — location = meaning |
| Billboard Labels | drei Text, truncated 28 chars, always facing camera | Memory content at a glance |
| Image Thumbnails | HTML texture on 3D plane, rendered as cards in 3D space | Multimodal memories visualized inline |
| Similarity Edges | Dual render: thin LineSegments core + thick TubeGeometry glow | Semantic relationships (cosine sim >= 0.70) |
| Cluster Hulls | ConvexGeometry, 12% opacity, clearcoat PBR material | Emergent meaning-clusters as translucent volumes |
| Trajectory Paths | Dashed lines, pattern-colored (green/orange/blue/magenta) | Agent attention movement through semantic space |
| Stabilizing Indicator | Pulsing sphere + orbiting torus + "converging" label | Real-time convergence/fixation detection in 3D |
| Node Selection | Saturn-like rings (2 tilted tori), wireframe edges, scale 1.8x | Which node is being inspected |
| Entry Animation | Spring scale from 0 + position lerp from prev trajectory point | Spatial path of incoming memories |
| Floating Animation | Gentle sine-wave bob, varies by X position (pinned nodes static) | Organic, living visualization |
| Bloom + Vignette | react-three/postprocessing EffectComposer | Cinematic visual quality |
| Dynamic Lighting | Key + fill + rim + ambient + hemisphere lights | Professional 3D rendering |
| Fog + Gradient BG | Exponential fog + CSS vertical gradient | Depth perception + atmosphere |

### Interaction Layer

| Feature | Access | Behavior |
|---|---|---|
| Orbit/Zoom/Pan | Mouse drag / scroll / right-drag | Full 3D navigation |
| Node Click | Click any sphere | Select → inspector opens, camera auto-focuses |
| Node Hover | Mouse hover | Node scales 1.3x, cursor → pointer |
| Relabel | NodeInspector text input + "Relabel" | Change memory label, broadcast to all clients |
| Annotate | NodeInspector text input + "Annotate" | Add queryable annotation (inspector panel) |
| Pin/Unpin | NodeInspector toggle button | Lock node position / release |
| Hide | NodeInspector button | Remove from view (still in vector store) |
| Delete | NodeInspector red button | Hard remove |
| Text Inject | EventInput "Inject" mode | Create new memory → embed → project → broadcast |
| Image Inject | EventInput drag-drop or file picker | Upload image → thumbnail + caption → embed |
| Semantic Search | EventInput "Search" mode | Query → top 8 results with similarity % |
| Agent Chat | "Agent" expandable panel | Natural language → ADK agent → tool calls |
| Timeline Scrub | Horizontal slider, 0–1 range | Rewind/replay atlas history, event-time spacing |
| Timeline Play | Play button or Space key | Auto-advance with configurable speed |
| Timeline Speed | Speed button cycles 0.25x to 4x | Slow-motion or fast-forward replay |
| Arrow Key Step | Left/Right arrow keys | Fine-grained step +/-0.02 |
| Math Tutorial | Expandable panel (bottom-right) | 6-section KaTeX explainer of all algorithms |
| Researcher Mode | Toggle inside math panel | Live stats: distances, similarity distributions, etc. |
| Voice Toggle | Mic button | Start/stop Live API voice session |

### Voice Layer (Gemini Live API)

| Feature | Implementation | Behavior |
|---|---|---|
| Ephemeral Token Auth | Backend /api/voice/token → auth_tokens.create | Secure per-session token, 1 use |
| Client-Direct Audio | Browser WebSocket → generativelanguage.googleapis.com | Zero relay latency |
| 5 Voice Tools | search_memory, get_trajectory_summary, get_atlas_stats, edit_node, ingest_text | Full atlas control by voice |
| Dual AudioContext | 16kHz mic capture + default-rate playback | Correct sample rates for Gemini |
| Live Transcription | inputAudioTranscription + outputAudioTranscription | Both directions displayed |
| Subtitle Overlay | SubtitleBar at bottom-center | "You" (cyan) / "Atlas" (purple) prefix |
| Proactive Alerts | trajectory_alert WS → sendClientContent + turnComplete:true | Model speaks without being asked |
| Interruption Handling | serverContent.interrupted → clear playback queue | Natural conversation flow |
| Error Recovery | Token retry + cleanup on disconnect | Tap to retry on error state |
| 5-State UI | idle/connecting/listening/speaking/error with color-coded button | Clear visual feedback |

### Intelligence Layer (ADK Agent)

| Feature | Implementation | Behavior |
|---|---|---|
| Gemini 2.5 Flash | ADK LlmAgent with system instruction | Conversational agent with tool use |
| 7 Memory Tools | search_memory, get_trajectory_summary, get_atlas_stats, edit_node, ingest_text, search_by_annotation, ingest_image | Full read/write memory access |
| Self-Diagnosis | Trajectory + search → pattern analysis | Agent diagnoses its own memory health |
| Citation Links | [[node:UUID\|label]] format in responses | Clickable links to specific nodes |
| Annotation Search | Case-insensitive substring matching | Find all flagged nodes by annotation text |
| Deprioritization | Keywords: review, fixation, deprioritize, duplicate, flagged | Annotations automatically affect search ranking |

### Backend Pipeline

| Stage | Technology | Output |
|---|---|---|
| Embed | Gemini Embedding 2 (768D or 3072D) | High-dimensional semantic vector |
| Project | Landmark Atlas PCA + barycentric interpolation | Stable 3D position |
| Cluster | k-means (auto k from landmark count) | Cluster assignment + hull computation |
| Similarity | Pairwise cosine (threshold >= 0.70) | Edge list for visualization |
| Trajectory | 5-point sliding window + 4-pattern classifier | Pattern + drift magnitude |
| Store | Vertex AI Vector Search or Qdrant | Persistent vector storage |
| Broadcast | WebSocket hub → all connected clients | Real-time sync across tabs/devices |

---

## TECHNICAL PROOF POINTS

### Models and APIs
- **Gemini 2.5 Flash** — ADK agent model; tool-calling, conversational, 1M context
- **Gemini 2.5 Flash Native Audio Preview** — Live API model; sub-second voice, affective dialog
- **Gemini Embedding 2** — 3,072-dim multimodal embeddings (text, image, audio, docs)
- **Ephemeral Tokens** — v1alpha auth tokens, 1 use per session, rotated automatically

### Architecture Stack
- **React 18.3** + **React Three Fiber 8.17** — declarative 3D with React lifecycle
- **Three.js 0.169** — WebGL rendering, 60fps with Bloom post-processing
- **Zustand 5.0** — reactive state management, zero-boilerplate
- **FastAPI** — async Python backend, WebSocket support, CORS
- **Google ADK >= 1.0** — agent framework with tool declarations and session management
- **Cloud Run** — one-command deploy, 0-to-5 autoscale, 1Gi/2CPU, session affinity

### Algorithms (documented in KaTeX Math Tutorial)
- **Landmark Atlas PCA** — stable 3D projection; new nodes don't move existing ones
- **Barycentric Interpolation** — k-nearest landmarks, cosine-weighted positioning
- **Cosine Similarity** — pairwise semantic distance, threshold-based edge rendering
- **k-Means Clustering** — emergent grouping, auto-k, convex hull boundaries
- **Trajectory Detection** — 5-point sliding window, step distance thresholds for 4 pattern classes
- **Drift Magnitude** — Euclidean distance from first to last point in trajectory window

### Performance
- **Sub-100ms** node injection → 3D rendering (embed + project + broadcast + animate)
- **Sub-second** voice response latency (ephemeral token, client-direct audio)
- **60fps** WebGL rendering with Bloom, up to 100+ nodes with edges and hulls
- **Under 2s** Cloud Run cold start
- **Real-time** WebSocket sync across multiple browser tabs

---

## ENTERPRISE VALUE PROPOSITION

### The Problem at Scale

Every enterprise deploying AI agents faces these challenges:

| Problem | Current Solution | Time to Diagnose |
|---|---|---|
| Agent gives repetitive answers | Read thousands of log lines | Hours to days |
| Agent misses relevant context | Manual embedding analysis | Requires ML engineer |
| Topic fixation in retrieval | A/B testing + user complaint analysis | Weeks |
| Memory quality degradation | Full retraining cycle | Days to weeks |
| Incident reconstruction | Timestamp correlation across systems | Hours |
| Cross-team agent diagnosis | Export data → notebook → presentation | Days |

### memAdmin Solution

| Problem | memAdmin Solution | Time to Diagnose |
|---|---|---|
| Agent gives repetitive answers | **Visual** — convergence sphere appears + trajectory STABILIZING | **3 seconds** |
| Agent misses relevant context | **Spatial** — see which clusters are isolated or over-connected | **10 seconds** |
| Topic fixation in retrieval | **Automatic** — trajectory detection alerts + voice narration | **Proactive** |
| Memory quality degradation | **Direct manipulation** — annotate, hide, rebalance, no retrain | **30 seconds** |
| Incident reconstruction | **Timeline replay** — scrub through event-time, watch it happen | **1 minute** |
| Cross-team agent diagnosis | **Shared view** — all stakeholders orbit the same atlas in their browser | **Real-time** |

### ROI Model

| Metric | Without memAdmin | With memAdmin |
|---|---|---|
| Mean Time to Detect (MTTD) | 4–48 hours | Under 5 seconds (proactive alert) |
| Mean Time to Diagnose | 2–8 hours | Under 30 seconds (spatial + agent self-diagnosis) |
| Mean Time to Repair (MTTR) | 1–5 days (retrain/redeploy) | Under 1 minute (annotate + inject) |
| Incident post-mortem | 4–16 hours (log analysis) | Under 5 minutes (timeline replay) |
| Specialist required | ML engineer + data scientist | Any operator |

---

## COMPETITIVE LANDSCAPE

| Capability | memAdmin | LangSmith | Weights and Biases | Arize | Custom Dashboards |
|---|---|---|---|---|---|
| 3D semantic visualization | Yes — Real-time, interactive | No | No | 2D scatter only | No |
| Trajectory pattern detection | Yes — 4 patterns, proactive | No | No | No | No |
| Direct memory manipulation | Yes — Annotate, pin, hide, delete | No — Read-only traces | No | No | No |
| Agent self-diagnosis | Yes — ADK agent reads own memory | No | No | No | No |
| Voice control | Yes — Gemini Live API | No | No | No | No |
| Proactive voice alerts | Yes — Trajectory → narration | No | No | No | No |
| Timeline replay | Yes — Event-time scrubbing | Partial (traces) | No | No | No |
| Real-time multi-client sync | Yes — WebSocket hub | No | No | No | No |
| Annotation-driven deprioritization | Yes — Auto search ranking | No | No | No | No |
| Math transparency | Yes — Full KaTeX documentation | No | No | No | No |
| One-command deploy | Yes — Cloud Run | SaaS (no self-host) | SaaS | SaaS | Custom |

---

## THE THOUGHT DELTA

### Before This Demo → After This Demo

| Before they think… | After they know… |
|---|---|
| "The AI seems off" → read thousands of logs | The atlas shows failure spatially in 3 seconds |
| Fixing agent behavior = retrain or redeploy | Fixing = annotate, hide duplicates, inject balance — done |
| There's no way to see if an agent is fixating | Trajectory detection catches it live — and the voice tells you |
| Logs are the diagnostic tool for AI | Logs are the wrong modality — cognition is spatial |
| The dashboard and the agent are separate things | The agent diagnoses itself through the same graph |
| Post-incident review = reconstruct from timestamps | Timeline replay = visual incident reconstruction |
| No math behind the visualizations | KaTeX tutorial + researcher mode = full transparency |
| Voice AI = chatbot with a microphone | Voice AI = spatial monitoring agent with proactive narration |
| Proactive alerts = email notifications | Atlas speaks alerts in real time during your session |
| Semantic memory is an opaque vector store | Semantic memory is visible, manipulable, diagnosable 3D space |
| AI observability = metrics dashboards | AI observability = spatial cognition admin |

---

## APPENDIX: DEMO RECOVERY PROCEDURES

### If Voice Fails
1. Check browser console for token endpoint errors
2. Ensure `GOOGLE_API_KEY` is set (separate from Vertex AI credentials)
3. Fallback: use Agent Chat (typed) — demonstrates same diagnostic loop without voice

### If Connection Drops
- Green dot turns red → WebSocket auto-reconnects (exponential backoff, 500ms–8s)
- Orbit the atlas while waiting — geometry persists client-side

### If Demo Data Looks Wrong
- Click "Reset Demo" in StatusHUD → reseeds 25 diverse memories
- Timeline cursor at 100% → all nodes visible

### If Trajectory Doesn't Shift
- Need minimum 5 points in trajectory window for pattern classification
- Inject 5+ topic-similar memories rapidly (1–2s spacing)
- The 25 seed memories are diverse — they establish EXPLORING baseline

### Key Numbers to Know

- Embedding model: Gemini Embedding 2 (768D default, up to 3072D)
- Projection: 3072D → 3D via landmark PCA
- Trajectory window: 5 points
- Similarity edge threshold: cosine >= 0.70
- Pattern classes: 4 (exploring, stabilizing, revisiting, modality shift)
- ADK agent tools: 7 (search, trajectory, stats, edit, ingest text/image, annotation search)
- Voice tools: 5 (excludes ingest_image and search_by_annotation)
- Cloud Run config: 1Gi RAM, 2 CPU, 1–5 instances, session affinity

### Opening Seed Dataset (25 Memories)

The **Load Demo** button injects these 25 memories via `/api/demo/seed`.
They are engineered to form **6–8 visible clusters** for maximum visual impact.

| Cluster        | Seed Memories                                                              |
|----------------|---------------------------------------------------------------------------|
| **Science/Physics** | Quantum mechanics double-slit · Astrophysics black holes · Climate change · CRISPR gene editing |
| **ML/CS**      | Deep learning transformers vs CNNs · Kubernetes deployment · REST API patterns · Haskell functional programming · Cryptography Caesar to RSA |
| **History/Philosophy** | Roman Empire Caesar · Greek mythology · Existentialism Sartre · Stoic philosophy Aurelius |
| **Music**      | Jazz improvisation · Bach baroque counterpoint · Acoustic guitar folk      |
| **Food/Craft** | Sourdough bread · Thai green curry · Fermentation kimchi · Leather craft · Japanese woodworking |
| **Visual Arts** | Monet water lilies · Renaissance golden ratio · Street photography        |
| **Garden/Nature** | Backyard garden tomatoes & herbs                                          |

**Why these 25:** Broad enough to start EXPLORING (high drift). Enough per-cluster density to form clear visible groupings with similarity edges. The cross-cluster diversity makes fixation (Act 3) visually dramatic — 5 ML memories piling into one corner while the rest of the atlas stays spread out.