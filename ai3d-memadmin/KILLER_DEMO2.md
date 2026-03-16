# AI3D memAdmin — Enterprise Keynote Demo v2

### Gemini Live Agent Challenge — Live Agents Category
### Gemini Live API + ADK + Voice-Driven Semantic Memory Administration

> **Format:** 4-minute enterprise keynote with live product demonstration.
> **Audience:** Hackathon judges, enterprise AI leaders, CTO-level technical audience.
> **Deployment:** Live on Google Cloud Run.
> **Core thesis:** AI agents fail silently. Their memory degrades, fixates, and drifts — and *nobody can see it happening*. Until now.

---

## TABLE OF CONTENTS

1. [Pre-Show Technical Checklist](#pre-show-technical-checklist)
2. [Act 1 — The Problem Nobody Sees (0:00–0:30)](#act-1--the-problem-nobody-sees-000030)
3. [Act 2 — See the Invisible (0:30–1:15)](#act-2--see-the-invisible-030115)
4. [Act 3 — Break It, Watch It Break (1:15–2:15)](#act-3--break-it-watch-it-break-115215)
5. [Act 4 — Voice: The Agent Speaks (2:15–3:15)](#act-4--voice-the-agent-speaks-215315)
6. [Act 5 — The Complete Loop (3:15–4:00)](#act-5--the-complete-loop-315400)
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
- [ ] Atlas is **empty** (fresh Cloud Run revision or reset)
- [ ] Pre-test voice: click mic → say "hello" → hear Atlas respond → click mic to stop
- [ ] Pre-test demo load: click "Load Demo" → verify 14 nodes appear → click "Reset Demo"
- [ ] Timeline scrubber at 100% (rightmost position)
- [ ] Agent Chat panel collapsed (just the "Agent" button visible)

### Backup Plan
- [ ] Screen recording of successful run (if live demo fails)
- [ ] `GOOGLE_API_KEY` verified in Cloud Run env vars
- [ ] Second browser tab ready at same URL

---

## ACT 1 — THE PROBLEM NOBODY SEES (0:00 – 0:30)

### The Opening Statement (0:00 – 0:10)

*Stand. Don't touch the keyboard yet. Dark atlas on screen — empty, ambient glow, subtle grid.*

> "Welcome to AI3D memAdmin — LIVE Edition.
>
> An intuitive 3D space where you can inspect, diagnose, and directly edit
> an AI agent's semantic memory — in real time, with your voice.
>
> Every enterprise running AI agents in production has the same invisible problem.
> Their agents forget. They fixate. They drift into narrow retrieval loops.
> And nobody knows — because there is no tool to see it happening.
>
> Today, every AI team diagnoses memory problems the same way:
> they read logs. Thousands of log lines. Hoping to spot a pattern
> that is, by definition, *spatial* — in a format that is *linear*.
>
> That's like diagnosing a brain tumor by reading a patient's diary."

### Load the Atlas (0:10 – 0:20)

Click **"Load Demo"** in the StatusHUD. 14 diverse memories inject — sourdough,
quantum mechanics, jazz, API design, mythology, climate science.

*Orbit the atlas slowly. Let the audience absorb the visual.*

> "This is memAdmin. Every sphere is a memory — a piece of knowledge an AI agent
> has learned. Position isn't random. Position *is* meaning. Nearby nodes are
> semantically similar. The clusters are emergent — not labeled, not tagged,
> just the raw geometry of 3,072-dimensional embeddings projected into 3D space."

### Point Out the Structure (0:20 – 0:30)

*Orbit to show cluster separation. Point at distinct groupings.*

> "See the structure? Science over here. Music over there. Food in its own
> region. These clusters formed from the *mathematics of meaning* —
> cosine similarity, PCA projection, k-means — all happening in real-time,
> all visible, all interactive.
>
> The StatusHUD tells you: 14 nodes, connected, atlas initialized.
> But the real signal is *spatial*."

---

## ACT 2 — SEE THE INVISIBLE (0:30 – 1:15)

### Trajectory as Diagnostic Signal (0:30 – 0:45)

Point at the **Trajectory HUD** (bottom center). It reads **EXPLORING** with high drift.

> "This is the trajectory indicator. Right now it says EXPLORING — high drift.
> That means the agent's attention is moving across diverse knowledge regions.
> Science, then music, then cooking. Healthy behavior.
>
> Four pattern classes, computed from a sliding window of the last 5 memory
> operations: EXPLORING, STABILIZING, REVISITING, MODALITY SHIFT.
> Each one tells you something different about the agent's cognitive health."

### Live Injection (0:45 – 0:55)

Type into the **Event Input**: `Using transformer attention heads to model protein folding`

*Node materializes. Watch it spring-animate from the previous trajectory point
to its resting position — between ML and science clusters. Cyan similarity
edges connect to related nodes. Camera auto-focuses.*

> "New memory. Watch where it lands — between machine learning and biochemistry.
> Because that's what it *means*. The similarity edges connect it to related
> knowledge. Every connected client sees this at the same time — WebSocket
> broadcast, sub-100ms latency."

### Semantic Search (0:55 – 1:05)

Toggle the Event Input to **Search** mode. Type: `music theory`

*Search results appear as clickable buttons with similarity percentages.
Click one — camera focuses on the node, NodeInspector opens.*

> "Semantic search against the entire memory space. Results ranked by cosine
> similarity with the query embedding. Click a result — the inspector opens.
> You can see the label, position, cluster, annotations — and you can
> relabel, annotate, pin, hide, or delete. Direct manipulation of the
> agent's memory, with immediate downstream effects."

### The Inspector and Annotations (1:05 – 1:15)

In the **Node Inspector** (right panel), type an annotation: `verified by operator`
and click **Annotate**. The annotation appears in the inspector's list.

> "Annotations aren't just labels — they're *queryable metadata with real
> downstream effects*. The agent can search by annotation, and annotations
> containing keywords like 'review', 'fixation', or 'deprioritize' cause
> those nodes to be automatically deprioritized in search results.
> The agent's behavior changes *immediately* —
> no retraining, no redeployment, no data pipeline."

---

## ACT 3 — BREAK IT, WATCH IT BREAK (1:15 – 2:15)

### The Setup (1:15 – 1:25)

> "In production, the most common failure mode is **topic fixation** — the agent
> starts retrieving the same narrow context over and over. Users complain:
> it sounds repetitive, misses context, gives the same answer to different
> questions. You open the logs. Thousands of entries. Nothing obvious.
>
> Now watch what it looks like when you can *see* it happen."

### Induce Fixation (1:25 – 1:50)

Switch Event Input back to **Inject** mode. Rapidly inject 5 ML-focused memories,
pausing 1–2 seconds between each:

1. `Gradient descent optimization for neural networks`
2. `Learning rate scheduling and warm-up strategies`
3. `Batch normalization and training stability`
4. `Backpropagation through computational graphs`
5. `Dropout regularization and overfitting prevention`

*Watch each node materialize in the same tight region. Trajectory path turns green.
The Trajectory HUD shifts: EXPLORING to STABILIZING. Drift collapses toward zero.
A pulsing green convergence sphere with rotating torus ring appears, labeled
"converging" — wrapping the fixation cluster.*

> "Five memories. Same topic. Watch the trajectory — it just collapsed from
> EXPLORING to STABILIZING. Drift went from wide-ranging to near zero. And
> there — the convergence indicator. A pulsing sphere showing *exactly where*
> the agent is fixating. In 3D space. In real time."

### The Diagnosis (1:50 – 2:00)

> "In a log file, those five entries look *perfectly normal* — five reasonable
> things about machine learning. But the *spatial pattern* is the signal.
> The agent's attention has collapsed into a single region of semantic space.
> It stopped exploring. That's the diagnosis — and it took *three seconds*."

### Ask the Agent (2:00 – 2:15)

Click the **Agent** button to expand the chat. Type:

> `The trajectory just went STABILIZING. What's happening and what should I do?`

The ADK agent calls `get_trajectory_summary`, sees stabilizing + low drift,
then calls `search_memory` to inspect the cluster. It responds conversationally,
with **clickable citations** linking to specific memory nodes:

> *"The last 5 memories are all within a tight ML/optimization cluster — positions
> within 0.02 of each other. The agent has stopped accessing broader context.
> I recommend annotating these nodes as [[node:abc123|Gradient descent optimization]]
> with 'review: fixation' to deprioritize them in search, or injecting a
> cross-domain memory to rebalance retrieval diversity."*

*Click a citation — camera zooms to that node.*

> "The agent just diagnosed itself. It read its own trajectory, searched its own
> memory space, and prescribed a fix — with *clickable links* to the exact nodes
> it's talking about. No other tool can do this."

---

## ACT 4 — VOICE: THE AGENT SPEAKS (2:15 – 3:15)

### Activate Voice (2:15 – 2:20)

Click the **mic button** (bottom-right). It transitions:
cyan "Voice" → amber "Connecting…" → green "Listening" with pulsing ring animation.

> "Now: Live API voice. The agent doesn't just respond in text — it *speaks*."

### Voice-Driven Search (2:20 – 2:35)

**Say aloud:** *"Search for anything about music"*

Atlas calls `search_memory`. The **SubtitleBar** appears at the bottom of the screen
showing live transcription — "You: Search for anything about music" in cyan,
then "Atlas: I found 2 nodes…" in purple.

Atlas responds conversationally via audio:

> *"I found 2 nodes in the music region: 'Jazz improvisation and modal harmony'
> and 'Bach fugues and counterpoint'. They're clustered together in the
> upper-right quadrant, well separated from the science and technology nodes."*

> "Voice search across semantic memory. Results described *spatially*, not just
> listed. And live transcription — every word, both directions, rendered as
> subtitles in real-time. No typing. No dashboard. Just speak."

### Voice-Driven Fix (2:35 – 2:50)

**Say aloud:** *"Ingest a new memory: Comparing Renaissance painting techniques with modern generative art"*

Atlas calls `ingest_text`. Node materializes far from the ML cluster.
The Trajectory HUD shifts to **EXPLORING**. Drift jumps back up.

> "One cross-domain memory, injected by voice, and the trajectory flips back
> to EXPLORING. The fixation is broken. Watch the convergence sphere disappear.
> Diagnosed, fixed, confirmed — by speaking to the atlas."

### Proactive Alert (2:50 – 3:05)

> "But here's what makes this different from any voice assistant you've seen."

When the trajectory shifts, the backend sends a `trajectory_alert` through
the WebSocket. **The voice assistant speaks automatically — without being asked:**

> *"Alert — the trajectory has shifted back to exploring. Drift is recovering.
> The cross-domain memory about Renaissance art broke the fixation pattern.
> The agent looks healthy again."*

*Subtitles scroll the narration in real time.*

> "The voice assistant *proactively* detected the trajectory shift and narrated
> what happened — without being asked. That's not a chatbot. That's a
> **monitoring system that talks back**."

### Voice System Summary (3:05 – 3:15)

**Say aloud:** *"Give me a summary of the atlas right now"*

Atlas calls `get_atlas_stats` and `get_trajectory_summary`:

> *"The atlas has 20 nodes across 5 clusters. Trajectory is exploring with
> increasing drift. The ML cluster shows 5 tightly grouped nodes that were
> previously causing fixation, but the latest cross-domain injection restored
> healthy exploration. All systems nominal."*

> "Full system health check — by voice, in 5 seconds."

---

## ACT 5 — THE COMPLETE LOOP (3:15 – 4:00)

### Timeline Replay (3:15 – 3:30)

Click mic to stop voice. Grab the **timeline scrubber**. Drag all the way left —
atlas empties. Slowly drag right.

*The timeline uses event-time — each memory gets equal spacing.
Nodes appear one by one. Similarity edges form. Clusters build.
Trajectory paths draw themselves. Watch the fixation form in slow motion —
five dots piling into one corner, convergence sphere appearing — then the
cross-domain injection restoring exploration.*

Tick marks on the scrubber show each node. Visible count updates: "5/20", "10/20", "15/20"…

> "Rewind and replay. Event-time — not wall-clock. Every memory gets equal weight.
> Watch the fixation form, step by step. Watch the fix land. This is the
> incident report, *writing itself*. No log grep. No timestamp correlation.
> Just press play."

### The Math Easter Egg (3:30 – 3:40)

Open the **Math Tutorial** panel.

> "For the researchers — every algorithm is documented with full LaTeX notation.
> Embeddings, cosine similarity, PCA projection, k-means clustering, trajectory
> detection. Nothing is a black box."

Toggle **Researcher Mode**. The live statistics panel appears:

> "Researcher Mode: embedding dimensions, pairwise distances, similarity
> distributions, cluster breakdowns, trajectory step magnitudes, modality
> counts — all updating in real time. The output of every algorithm, visible."

### The Close (3:40 – 4:00)

*Close the math panel. Orbit the atlas slowly. Let the visual speak.*

> "Let me name what you just saw — because no other tool does any of it:
>
> **DETECT** — Trajectory shifts from exploring to stabilizing.
> Realtime pattern detection, not log grep.
>
> **DIAGNOSE** — The agent reads its own trajectory, searches its own memory,
> and tells you what's wrong — in text *and* voice.
>
> **FIX** — Operator annotates nodes to deprioritize them in search,
> hides duplicates, or injects cross-domain balance — no retraining,
> no redeployment.
>
> **VERIFY** — One injection confirms the fix. Trajectory returns to exploring.
>
> **AUDIT** — Timeline replay reconstructs any incident, step by step.
>
> **NARRATE** — The Live API voice assistant monitors, alerts, and explains —
> without being asked."

*Pause. Final orbit.*

> "Every AI system in production needs an admin panel for its memory.
> This is the only one that exists. And this one *talks back*."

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
| Annotate | NodeInspector text input + "Annotate" | Add queryable annotation with amber badge |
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
- Click "Reset Demo" in StatusHUD → reseeds 14 diverse memories
- Timeline cursor at 100% → all nodes visible

### If Trajectory Doesn't Shift
- Need minimum 5 points in trajectory window for pattern classification
- Inject 5+ topic-similar memories rapidly (1–2s spacing)
- The 14 seed memories are diverse — they establish EXPLORING baseline

### Key Numbers to Know
- Embedding model: Gemini Embedding 2 (768D default, up to 3072D)
- Projection: 3072D → 3D via landmark PCA
- Trajectory window: 5 points
- Similarity edge threshold: cosine >= 0.70
- Pattern classes: 4 (exploring, stabilizing, revisiting, modality shift)
- ADK agent tools: 7 (search, trajectory, stats, edit, ingest text/image, annotation search)
- Voice tools: 5 (excludes ingest_image and search_by_annotation)
- Cloud Run config: 1Gi RAM, 2 CPU, 1–5 instances, session affinity