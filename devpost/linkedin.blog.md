# What If You Could See an AI Agent's Thinking Memory — and Diagnose or Shape It?

*Building AI3D memAdmin: A Voice-Driven 3D Memory Administration Tool with Gemini Live API, ADK, and Cloud Run*

---

AI agents are everywhere now. They summarize documents, write code, answer customer questions. But here's something nobody talks about: **they fail silently.**

An agent fixates on one topic and gives repetitive answers. Its memory fills with duplicate context. It drifts away from what matters. And you — the operator — have no idea. Because the only diagnostic tool is log files. Thousands of lines of flat text for a fundamentally *spatial* problem.

We built the tool that should have existed years ago.

---

## The Idea: Memory Is Spatial

Every AI agent that uses retrieval-augmented generation (RAG) has a vector store — a collection of high-dimensional embeddings that encode meaning. When I realized these embeddings have rich spatial structure — clusters, trajectories, density patterns — I knew that rendering them flat was the wrong modality entirely.

What if every memory was a sphere in 3D space? What if position *was* meaning? What if you could see fixation forming in real time, diagnose it in three seconds, and fix it with your voice?

That's **AI3D memAdmin**.

We even built a "drifted" dataset — 20 memories that show exactly what a broken agent looks like — so you can see the problem before seeing the solution.

---

## What It Does

Open the app and you see a dark 3D space. Click **"⚠ Drifted"** and 20 memories load — nearly all about ML optimization. They collapse into a single tight cluster. This is an agent that fixated, drifted, and forgot everything else. The problem is visible in three seconds.

Now click **"▶ Demo"** and 25 diverse memories replace them — Roman history, jazz theory, quantum physics, sourdough baking, cryptography. Each one is a glowing sphere. Nearby spheres are semantically similar. Clusters bloom across 3D space: science over here, music over there, food in its own region.

This is what *healthy* agent memory looks like. The contrast is instant.

**Now break the healthy atlas.** Inject five memories about the same narrow topic — machine learning optimization. Watch them pile into a single tight cluster. The trajectory indicator shifts from EXPLORING to STABILIZING. A convergence sphere appears, wrapping the fixation. Three seconds. That's how long it takes to see what would take hours to find in log files.

**Now ask the agent what's wrong.** Type into the chat: "Trajectory went STABILIZING. What's happening?" The embedded ADK agent (Gemini 2.5 Flash) reads its own trajectory data, searches its own memory graph, and responds: *"Last 5 memories cluster tightly in ML/optimization. Recommend annotating with 'review: fixation' to deprioritize, or injecting cross-domain memory."* With clickable citations that zoom the camera to the exact nodes it's talking about.

An AI agent that diagnoses its own cognition.

**Now talk to it.** Click the microphone. Say: *"Ingest a new memory: Comparing Renaissance painting with modern generative art."* The Gemini Live API processes your voice in real time. A new node materializes far from the ML cluster. The trajectory recovers to EXPLORING. Fixation broken — by voice.

Then, without being asked, the agent speaks: *"Alert — trajectory shifted back to exploring. The cross-domain memory broke the fixation."* Proactive monitoring. A system that watches itself and tells you what changed.

Finally, grab the timeline scrubber. Rewind. Watch the fixation form in slow motion. Watch the fix land. The incident report writes itself.

---

## How We Built It with Google AI

### Gemini Embedding 2 — The Foundation

Every memory gets embedded into a 768-dimensional vector using Gemini Embedding 2 (the model supports up to 3,072D). These embeddings are the foundation of everything — positioning in 3D space, similarity edges, cluster detection, trajectory tracking. The multimodal capability means text, images, and documents all live in the same semantic space.

### Gemini Live API — The Voice

This was the hardest integration and the most rewarding. The browser captures microphone audio at 16kHz, encodes it to PCM, and streams directly to Gemini Live API via WebSocket. No backend relay — we use ephemeral tokens (v1alpha) for client-direct connections with sub-second latency.

The model responds with audio, tool calls, and transcriptions simultaneously. Five voice tools give full atlas control: search, inject, diagnose, edit, and get stats. But the real magic is proactive alerts — when the trajectory shifts, we inject context via `sendClientContent` with `turnComplete: true`, and the model narrates the change without being asked.

Getting this right required dual AudioContexts (16kHz for mic input, default rate for playback), careful interruption handling, and a 5-state UI (idle → connecting → listening → speaking → error). But the result is worth it: speaking to an AI memory atlas and hearing it speak back feels qualitatively different from typing.

### Google ADK — The Agent Brain

The ADK agent (Gemini 2.5 Flash) has seven custom tools: `search_memory`, `get_trajectory_summary`, `get_atlas_stats`, `edit_node`, `ingest_text`, `search_by_annotation`, and `ingest_image`. It operates on the same semantic pipeline as the rest of the system.

What makes this unique: the agent diagnoses *itself*. It reads its own trajectory data ("the last 5 points are converging"), searches its own embeddings ("these nodes cluster in ML/optimization"), and prescribes fixes ("annotate with 'review: fixation' to deprioritize"). The citations are clickable links to specific nodes in the 3D space.

### Google Cloud Run — The Deployment

A single shell script (`infra/cloudrun/deploy.sh`) handles everything: multi-stage Docker build (Node.js frontend → Python runtime), Artifact Registry push, and Cloud Run deployment with Vertex AI integration, session affinity, and auto-scaling. One command, zero manual steps.

---

## The Technical Challenge: Stable 3D Projection

The hardest technical problem wasn't the voice pipeline or the agent integration — it was making the 3D visualization *stable*.

Standard dimensionality reduction (t-SNE, UMAP) recomputes globally. Every new memory causes all existing nodes to jump. In a real-time system, that's unusable.

We invented **Landmark Atlas PCA**: select landmark points from the initial batch, freeze their 3D positions via PCA, then project new embeddings by interpolating from k-nearest landmarks using barycentric weights. New nodes land smoothly. Existing nodes don't move. The topology is preserved. Every algorithm is documented in KaTeX so nothing is a black box.

---

## What This Changes

| Before | After |
|--------|-------|
| Agent gives repetitive answers → read thousands of logs | Convergence sphere appears in 3 seconds |
| Fixing agent behavior = retrain | Annotate + inject = done, no retraining |
| No way to see if an agent is fixating | Trajectory detection catches it live |
| Post-incident review = reconstruct from timestamps | Timeline replay = visual reconstruction |
| Dashboard and agent are separate | The agent diagnoses itself through the same graph |

The core insight: **AI observability is a spatial problem being solved with flat tools.** Logs, metrics, and traces are the wrong modality for understanding cognition. Memory is spatial. Attention is spatial. Fixation is spatial. The tools should be too.

---

## Try It

AI3D memAdmin is open source and deployed live on Cloud Run.

- **Live demo:** https://ai3d-memadmin-591170576088.us-central1.run.app
- **Repository:** https://github.com/YOUR_ORG/ai3d-memadmin
- **Built for:** Gemini Live Agent Challenge — Live Agents Category

Built with Gemini 2.5 Flash, Gemini Live API, Gemini Embedding 2, Google ADK, and Google Cloud Run.

---

*If you're building with AI agents and want to see what's actually happening inside them — not just what they output — this is for you. The agent doesn't just respond. It sees what logs can't, speaks what dashboards won't, and diagnoses itself.*
