# AI3D memAdmin — 2-Minute Live Demo

> **Audience:** Investors, technical leads, AI/ML teams.
> **Setup:** Browser open to deployed URL. Atlas is empty (fresh instance).
> **Core premise:** Don't show features. Show a diagnosis that is **impossible**
> without this tool — then fix the problem live, on stage, in 10 seconds.

---

## ACT 1 — A HEALTHY AGENT (0:00 – 0:30)

### 0:00 – SETUP (10s)

> "Imagine you're running an AI agent in production. A customer-facing assistant.
> It's been live for a few hours. Let's look at what its memory looks like."

Click **Load Demo**. 25 memories inject. Orbit the atlas.

> "Every sphere is something the agent has learned or been told. Position is
> meaning — not a label, not a tag, just the raw geometry of the embedding.
> Nearby nodes are semantically similar. The clusters are emergent."

### 0:10 – WHAT "HEALTHY" LOOKS LIKE (10s)

Point at the Trajectory HUD: it reads **EXPLORING**, drift is high.

> "See the trajectory? EXPLORING. High drift. That's healthy. It means the
> agent's attention is moving across its knowledge — science, music, food,
> history. It's retrieving from a wide context. Good."

### 0:20 – ONE LIVE INJECTION (10s)

Type into event input: `Using transformer attention heads to model protein folding`

Node materializes between ML and science clusters. Edges connect.

> "New memory. Lands between machine learning and biochemistry — because
> that's what it means. Every connected client sees this at the same time.
> This is the baseline. Now let's break it."

---

## ACT 2 — BREAK THE AGENT (0:30 – 1:00)

### 0:30 – SIMULATE A FAILURE MODE (20s)

> "In production, a common failure is **topic fixation** — the agent starts
> retrieving the same narrow context over and over. Users complain: it sounds
> repetitive, it misses context, it gives the same answer to different questions.
> You open the logs. Thousands of entries. Nothing obvious. Now watch."

Rapidly inject, pausing 1–2s between each:
- `Gradient descent optimization for neural networks`
- `Learning rate scheduling and warm-up strategies`
- `Batch normalization and training stability`
- `Backpropagation through computational graphs`
- `Dropout regularization and overfitting prevention`

Watch the Trajectory HUD shift: **EXPLORING → STABILIZING**. Drift collapses
to near zero. All five nodes cluster tightly in one region. A pulsing **green
convergence sphere** wraps the cluster — the atlas is literally showing you
the fixation as it forms.

### 0:50 – THE DIAGNOSIS (10s)

> "There it is. Five memories in a row, same topic. The trajectory just went
> from EXPLORING to STABILIZING. Drift collapsed to near zero. The atlas is
> showing you, *visually*, that the agent has collapsed into one region of
> meaning. It's fixating."
>
> "In a log file, those five entries look normal — five reasonable things
> about ML. But the *spatial pattern* is the signal. The agent stopped
> exploring. That's the diagnosis. It took three seconds."

---

## ACT 3 — FIX IT LIVE (1:00 – 1:35)

### 1:00 – ASK THE AGENT (15s)

Open **Agent Chat**. Type:

> `The trajectory just went STABILIZING. What's happening and what should I do about it?`

The agent calls `get_trajectory_summary`, sees the stabilizing pattern and low
drift, then calls `search_memory` for the recent ML cluster. It responds with
something like: *"The last 5 memories are all within a tight ML/optimization
cluster — positions within 0.02 of each other. The agent has stopped accessing
broader context. Recommend annotating these nodes as 'review: topic fixation'
or hiding duplicates to rebalance retrieval."*

> "The agent just diagnosed itself. It read the trajectory, searched its own
> memory, and told you what to do. Let's do it."

### 1:15 – INTERVENE IN 10 SECONDS (10s)

Click one of the fixation nodes in the atlas. The **Node Inspector** opens.

Click **Annotate** → type `fixation cluster — review`. An amber diamond
appears on the node — the annotation is now **live metadata** the agent can
read. Click **Hide** on two of the redundant nodes. They fade from the atlas.

> "Two actions. The annotation tells the agent these nodes are flagged —
> any future search deprioritizes them automatically. The hidden duplicates
> are gone. No redeployment. No retraining. No data pipeline job. Just
> direct manipulation of the memory graph with real downstream effects."

### 1:25 – INJECT THE FIX (10s)

Type into event input: `Comparing Renaissance painting techniques with modern generative art`

Node lands far from the ML cluster. Trajectory HUD shifts to **EXPLORING**.
Drift jumps back up.

> "One cross-domain memory and the trajectory flips back to EXPLORING. The
> agent is healthy again. We diagnosed a failure mode, verified the fix, and
> confirmed recovery — all in about 30 seconds, all visible in the same view.
> With any other tool, this is a days-long investigation through log files."

---

## ACT 4 — PROVE IT'S NOT JUST PRETTY (1:35 – 2:00)

### 1:35 – TIMELINE REPLAY (10s)

Grab the **timeline scrubber**. Drag left — the atlas empties. Slowly drag right.
The timeline uses **event-time** — each memory gets equal spacing, so you can
step through the fixation one node at a time.

> "Rewind. Step through event by event — watch the fixation form in slow motion.
> Diverse nodes scatter… then five dots pile up in one corner. The convergence
> sphere appears. This is the incident report, writing itself."

### 1:45 – THE MATH EASTER EGG (10s)

Click the **∑ button** (bottom-right corner). The KaTeX-rendered math tutorial opens.

> "For the researchers in the room — every algorithm is documented with full
> LaTeX notation. Embeddings, cosine similarity, PCA, K-Means, trajectory
> detection. And toggle **Researcher Mode** to see live atlas statistics:
> pairwise distances, similarity distributions, cluster breakdowns, step
> magnitudes — updating in real time."

Toggle the 🔬 Researcher button. Live stats panel appears alongside the math.

### 1:55 – THE CLOSE (5s)

> "This is memAdmin. The only tool that turns 'the AI seems off' into a
> spatial diagnosis in seconds — and lets you fix it without retraining,
> without redeploying, without reading ten thousand log lines."

Pause. Orbit the atlas.

> "Every AI system needs an admin panel for its memory. This is it."

---

## WHY THIS DEMO IS INDISPENSABLE (not just impressive)

The demo doesn't say "look, 3D." It executes a **complete diagnostic loop**
that is impossible with any existing tool:

```
DETECT    →  Trajectory shifts EXPLORING → STABILIZING
           (realtime pattern detection, not log grep)

DIAGNOSE  →  Agent reads its own trajectory + searches its own memory
           (self-diagnosis via spatial reasoning)

FIX       →  Operator annotates flagged nodes (deprioritized in search)
           + hides redundant nodes (direct manipulation, no redeploy)

VERIFY    →  One cross-domain injection → trajectory returns to EXPLORING
           (instant confirmation of recovery)

AUDIT     →  Timeline scrub replays the entire incident
           (temporal evidence for postmortem)

QUERY     →  Agent uses search_by_annotation to find all flagged nodes
           (annotations are queryable metadata, not just labels)
```

**No other tool can do any single step of this loop, let alone all six.**

## THE THOUGHT DELTA

| Before this demo they think… | After this demo they know… |
|---|---|
| "The AI seems off" → read thousands of logs | The atlas shows the failure **spatially in 3 seconds** |
| Fixing agent behavior = retrain or redeploy | Fixing = **annotate to deprioritize, hide duplicates, done** |
| There's no way to see if an agent is fixating | **Trajectory detection catches it live** |
| Logs are the diagnostic tool for AI | Logs are the **wrong modality** — cognition is spatial |
| The dashboard and the agent are separate things | The agent **diagnoses itself** through the same graph |
| Post-incident review = reconstruct from timestamps | **Timeline replay** = visual incident replay |
| No mathematical rigor behind the visualizations | **KaTeX tutorial + researcher mode** = full transparency |
| Can't tell if the agent is converging or diverse | **Convergence sphere** pulses when stabilizing |

## TECHNICAL PROOF POINTS

- **Gemini Embedding 2** — 3072-dim multimodal embeddings (text, image, audio, docs)
- **Landmark Atlas** — PCA + k-nearest barycentric interpolation for stable 3D projection (no jitter on new data)
- **ADK Agent** — Gemini 2.5 Flash with 7 memory tools (including annotation search), full callback telemetry
- **Trajectory Tracker** — 5-point sliding window, 4 pattern classes (exploring / stabilizing / revisiting / modality transition), drift magnitude, segment history
- **Stabilizing Indicator** — pulsing green convergence sphere + rotating torus ring when agent fixates
- **React Three Fiber** — 60fps WebGL with lit geometry (emissive meshStandardMaterial), cluster hulls, similarity edges with glow tubes, trajectory paths
- **Event-Time Timeline** — scrubber spaces nodes by event order (not wall-clock), making replay intuitive for demos
- **KaTeX Math Tutorial** — 6-section LaTeX-rendered explainer of all algorithms (easter egg)
- **Researcher Mode** — live stats panel: embedding dims, pairwise distances, similarity distributions, cluster breakdown, trajectory step magnitudes
- **Cloud Run** — one-command deploy, 0→5 autoscale, sub-2s cold start
- **WebSocket hub** — all clients sync in real-time, every ingest/edit broadcast instantly