# AI3D memAdmin

**Realtime multimodal semantic memory visualization and editing system for live AI agents.**

AI3D memAdmin lets a human observe and shape the semantic memory of an AI system in realtime. It is not a chatbot — it is a live semantic atlas and memory debugger.

## Architecture

```
┌─────────────────────────────────────────────────────────────────┐
│  Frontend (React + Three.js + React Three Fiber)                │
│  ┌──────────┐  ┌───────────┐  ┌────────────┐  ┌─────────────┐  │
│  │ AtlasScene│  │TrajectoryHUD│  │NodeInspector│  │ AgentChat  │  │
│  └─────┬────┘  └─────┬─────┘  └──────┬─────┘  └──────┬──────┘  │
│        └──────────────┴───────────────┴───────────────┘         │
│                              WebSocket                          │
└──────────────────────────────┬──────────────────────────────────┘
                               │
┌──────────────────────────────┴──────────────────────────────────┐
│  Backend (FastAPI + ADK Agent Runtime)                           │
│  ┌────────────┐  ┌──────────────┐  ┌──────────────────────────┐ │
│  │ ADK Agent   │  │ REST API      │  │ WebSocket Hub           │ │
│  │ (Gemini 3)  │  │ /api/events   │  │ Broadcasts updates      │ │
│  │ Tools:      │  │ /api/nodes    │  │ to all connected        │ │
│  │  ingest     │  │ /api/atlas    │  │ frontends               │ │
│  │  search     │  │ /api/agent    │  └──────────┬─────────────┘ │
│  │  edit       │  └──────┬───────┘              │               │
│  └──────┬─────┘         │                      │               │
│         └───────────────┼──────────────────────┘               │
│                         │                                       │
│  ┌──────────────────────┴──────────────────────────────────────┐│
│  │              Semantic Pipeline                               ││
│  │  ┌───────────┐  ┌──────────┐  ┌───────────┐  ┌──────────┐  ││
│  │  │ Embeddings │  │  Atlas    │  │Trajectories│  │ VectorDB │  ││
│  │  │ (Gemini    │  │ (Landmark │  │ (Pattern   │  │ (Qdrant/ │  ││
│  │  │  Embed 2)  │  │  -based)  │  │  Tracker)  │  │  Vertex) │  ││
│  │  └───────────┘  └──────────┘  └───────────┘  └──────────┘  ││
│  └─────────────────────────────────────────────────────────────┘│
└─────────────────────────────────────────────────────────────────┘
```

## Key Features

- **Multimodal event ingestion** — text, images, audio, video, documents, agent outputs
- **Gemini Embedding 2** — shared multimodal vector space
- **Stable 3D semantic atlas** — landmark-based projection that doesn't recompute globally
- **Live trajectory tracking** — stabilization, exploration, revisiting, modality transitions
- **Memory editing** — relabel, merge, pin, annotate, hide, delete nodes
- **ADK agent runtime** — Gemini-powered agent with custom tools for memory operations
- **Pluggable vector store** — Qdrant (local) or Vertex AI Vector Search (cloud)
- **Realtime WebSocket streaming** — instant updates to all connected frontends

## Semantic Atlas

The atlas uses a **landmark-based reference system** instead of globally re-projecting:

1. Collect initial embeddings → k-means to select landmark centroids
2. PCA to project landmarks into frozen 3D coordinates
3. New embeddings are positioned via distance-weighted interpolation from k-nearest landmarks
4. Far outliers trigger **local expansion** — new landmarks added without breaking existing coordinates

## Project Structure

```
ai3d-memadmin/
├── adk_app/                    # ADK agent runtime
│   ├── agents/memadmin.py      # Root agent definition
│   ├── tools/memory_tools.py   # Custom ADK tools
│   ├── callbacks/              # Semantic telemetry hooks
│   ├── runtime/pipeline.py     # Semantic event pipeline
│   └── agent.py                # ADK entry point
├── backend/
│   ├── config.py               # Environment-based config
│   ├── models.py               # Shared Pydantic models
│   ├── embeddings/service.py   # Gemini Embedding 2 client
│   ├── vectorstore/            # Pluggable vector storage
│   │   ├── base.py             # Abstract interface
│   │   ├── qdrant_store.py     # Qdrant implementation
│   │   ├── vertex_store.py     # Vertex AI Vector Search
│   │   └── factory.py          # Backend factory
│   ├── atlas/engine.py         # Landmark-based 3D atlas
│   ├── trajectories/tracker.py # Semantic trajectory detection
│   └── websocket/hub.py        # WebSocket broadcast hub
├── frontend/
│   └── src/
│       ├── App.tsx             # Root component
│       ├── scene/              # Three.js/R3F 3D components
│       │   ├── AtlasScene.tsx  # Main 3D canvas
│       │   ├── SemanticNode.tsx# Node spheres
│       │   ├── TrajectoryPath.tsx # Trajectory lines
│       │   └── AtlasEnvironment.tsx
│       ├── components/         # Overlay HUD panels
│       │   ├── StatusHUD.tsx
│       │   ├── NodeInspector.tsx
│       │   ├── TrajectoryHUD.tsx
│       │   ├── EventInput.tsx
│       │   └── AgentChat.tsx
│       ├── state/store.ts      # Zustand state management
│       └── streaming/ws.ts     # WebSocket client
├── infra/
│   ├── cloudrun/deploy.sh      # Cloud Run deploy script
│   └── env/cloudrun.env        # Cloud Run env template
├── scripts/
│   ├── dev.sh                  # Local dev runner
│   └── seed.sh                 # Sample data seeder
├── server.py                   # FastAPI application
├── Dockerfile                  # Multi-stage container build
├── pyproject.toml
└── .env.example
```

## Quick Start

### Prerequisites

- Python 3.11+
- Node.js 18+
- Docker (for Qdrant)
- A Google AI API key (`GOOGLE_API_KEY`)

### 1. Setup

```bash
cd ai3d-memadmin

# Copy env and add your API key
cp .env.example .env
# Edit .env → set GOOGLE_API_KEY

# Create Python environment
python3 -m venv .venv
source .venv/bin/activate
pip install -e ".[dev]"

# Install frontend deps
cd frontend && npm install && cd ..
```

### 2. Start Qdrant

```bash
docker run -d --name qdrant-memadmin -p 6333:6333 qdrant/qdrant:latest
```

### 3. Start Backend

```bash
uvicorn server:app --host 0.0.0.0 --port 8080 --reload
```

### 4. Start Frontend

```bash
cd frontend
npm run dev
```

Open **http://localhost:5173**

### 5. Seed Sample Data (optional)

```bash
bash scripts/seed.sh
```

### One-command Dev

```bash
bash scripts/dev.sh
```

## API Reference

| Method | Endpoint | Description |
|--------|----------|-------------|
| POST | `/api/events` | Ingest a semantic event |
| POST | `/api/events/batch` | Batch ingest events |
| GET | `/api/atlas/snapshot` | Full atlas state |
| POST | `/api/nodes/edit` | Edit a memory node |
| GET | `/api/nodes/search?query=...&top_k=20` | Semantic search |
| GET | `/api/trajectories` | Trajectory data |
| GET | `/api/stats` | System statistics |
| POST | `/api/agent/chat` | Chat with ADK agent |
| WS | `/ws` | Realtime atlas updates |

## ADK Agent

The agent exposes these tools:

| Tool | Description |
|------|-------------|
| `ingest_text` | Embed and store a text event |
| `ingest_image` | Embed and store an image description |
| `search_memory` | Semantic similarity search |
| `edit_node` | Relabel, pin, annotate, hide, or delete nodes |
| `get_trajectory_summary` | Report on semantic movement patterns |
| `get_atlas_stats` | Report atlas state and statistics |

Use `adk web adk_app` for the ADK playground, or interact via the Agent Chat panel in the frontend.

## Cloud Run Deployment

```bash
bash infra/cloudrun/deploy.sh YOUR_PROJECT_ID us-central1
```

Requires:
- `gcloud` CLI authenticated
- Artifact Registry enabled
- Vertex AI API enabled (for Gemini + embeddings)

For production, switch to `VECTOR_STORE_BACKEND=vertex` and configure Vertex AI Vector Search.

## Extending

The architecture is designed for multi-agent expansion:

- Add sub-agents under `adk_app/agents/` for specialized analysis
- Add tools under `adk_app/tools/` for new data sources
- Add trajectory patterns in `backend/trajectories/tracker.py`
- Add new 3D visualization components in `frontend/src/scene/`

## License

MIT
