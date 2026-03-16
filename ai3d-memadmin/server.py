"""FastAPI server – exposes REST API, WebSocket endpoint, and ADK runner."""

from __future__ import annotations

import asyncio
import logging
import os
import re
import uuid as _uuid
from contextlib import asynccontextmanager
from pathlib import Path

from fastapi import FastAPI, WebSocket, WebSocketDisconnect, UploadFile, File, Form
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import FileResponse
from fastapi.staticfiles import StaticFiles
from google.adk.runners import Runner
from google.adk.sessions import InMemorySessionService
from google.genai import types

from adk_app.agents.memadmin import root_agent
from adk_app.runtime.pipeline import get_pipeline
from backend.config import settings
from backend.embeddings.service import get_embedding_service
from backend.models import NodeEdit, SemanticEvent
from backend.websocket.hub import hub

logging.basicConfig(level=logging.INFO)
logger = logging.getLogger(__name__)

APP_NAME = "ai3d_memadmin"
session_service = InMemorySessionService()
runner = Runner(
    agent=root_agent,
    app_name=APP_NAME,
    session_service=session_service,
)


@asynccontextmanager
async def lifespan(app: FastAPI):
    """Initialize pipeline on startup."""
    pipeline = get_pipeline()
    await pipeline.initialize()
    logger.info("AI3D memAdmin server started")
    yield
    logger.info("AI3D memAdmin server shutting down")


app = FastAPI(title="AI3D memAdmin", version="0.1.0", lifespan=lifespan)

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


# ── REST Endpoints ──────────────────────────────────────────────


@app.post("/api/events")
async def ingest_event(event: SemanticEvent):
    """Ingest a semantic event via REST."""
    embed_svc = get_embedding_service()
    pipeline = get_pipeline()

    if event.content_text:
        embedding = await embed_svc.embed_text(event.content_text)
        node = await pipeline.ingest(
            embedding=embedding,
            modality=event.modality,
            label=event.content_text[:80],
            source=event.source,
            metadata=event.metadata,
        )
        return {"node_id": node.id, "position_3d": node.position_3d}

    return {"error": "No embeddable content provided"}


@app.post("/api/events/batch")
async def ingest_batch(events: list[SemanticEvent]):
    """Ingest multiple events."""
    embed_svc = get_embedding_service()
    pipeline = get_pipeline()
    results = []

    texts = [e.content_text for e in events if e.content_text]
    if texts:
        embeddings = await embed_svc.embed_texts(texts)
        text_events = [e for e in events if e.content_text]
        for e, emb in zip(text_events, embeddings):
            node = await pipeline.ingest(
                embedding=emb,
                modality=e.modality,
                label=(e.content_text or "")[:80],
                source=e.source,
                metadata=e.metadata,
            )
            results.append({"node_id": node.id, "position_3d": node.position_3d})

    return {"ingested": len(results), "results": results}


# ── Demo / Seed ─────────────────────────────────────────────────

DEMO_EVENTS = [
    "The history of the Roman Empire and Caesars assassination in 44 BC",
    "How to bake sourdough bread with wild yeast starter",
    "Deep learning architectures transformers vs convolutional neural networks",
    "Impressionist paintings by Claude Monet and the water lilies series",
    "Jazz improvisation techniques for saxophone and trumpet",
    "Quantum mechanics and the double slit experiment",
    "Growing tomatoes and herbs in a backyard garden",
    "REST API design patterns and microservice communication",
    "Philosophy of existentialism by Sartre and Camus",
    "Ancient Greek mythology Zeus Athena and the Trojan War",
    "Machine learning model deployment with Kubernetes containers",
    "Cooking Thai green curry with coconut milk and lemongrass",
    "Bach fugues and baroque counterpoint music theory",
    "Introduction to leather craft and hand stitching techniques",
    "Climate change science and carbon emissions reduction",
    "The golden ratio in Renaissance architecture and Da Vinci",
    "Functional programming with Haskell monads and type classes",
    "Fermentation science for kimchi and sauerkraut",
    "Street photography composition and the decisive moment",
    "Stoic philosophy and Marcus Aurelius Meditations",
    "CRISPR gene editing and its ethical implications",
    "Acoustic guitar fingerpicking patterns in folk music",
    "The history of cryptography from Caesar cipher to RSA",
    "Japanese woodworking joints and hand tool techniques",
    "Astrophysics of black holes and Hawking radiation",
]

# Drifted dataset: illustrates "AI agents forget, fixate, and drift"
# Starts broad → drifts toward ML → fixates on optimization
DEMO_DRIFTED_EVENTS = [
    # The agent started broad…
    "Introduction to computational biology and protein structure prediction",
    "Climate modeling using differential equations and numerical simulation",
    "Quantum computing algorithms for molecular simulation",
    # …then drifted toward ML…
    "Neural network architectures for scientific computing applications",
    "Deep learning approaches to solving partial differential equations",
    "Transfer learning from large pretrained models to domain tasks",
    "Attention mechanisms in transformer architectures explained",
    # …and fixated on optimisation (10 near-identical topics)
    "Gradient descent optimization for neural networks",
    "Stochastic gradient descent variants Adam RMSProp and AdaGrad",
    "Learning rate scheduling cosine annealing and warm restarts",
    "Batch normalization and its effect on training stability",
    "Weight initialization strategies Xavier and Kaiming methods",
    "Dropout regularization and preventing overfitting in deep networks",
    "L1 and L2 regularization techniques for model generalization",
    "Backpropagation through computational graphs and automatic differentiation",
    "Hyperparameter tuning with Bayesian optimization and grid search",
    "Loss function design cross entropy focal loss and contrastive learning",
    "Gradient clipping and exploding gradient prevention techniques",
    "Mixed precision training with float16 and bfloat16 for efficiency",
    "Early stopping and validation loss monitoring during training",
]


@app.post("/api/demo/reset")
async def demo_reset():
    """Clear all nodes and reset atlas state for a fresh start."""
    pipeline = get_pipeline()
    pipeline.trajectory_tracker.reset()
    existing = await pipeline.vector_store.get_all()
    for node in existing:
        await pipeline.vector_store.delete(node.id)
    # Reset atlas engine internal state
    atlas = pipeline.atlas
    atlas._initialized = False
    atlas._landmark_embeddings = None
    atlas._landmark_positions = None
    atlas._pca = None
    atlas._kmeans = None
    atlas._cluster_kmeans = None
    atlas._buffer.clear()
    if hasattr(atlas, "_pca_raw_mean"):
        del atlas._pca_raw_mean
    if hasattr(atlas, "_pca_raw_half_range"):
        del atlas._pca_raw_half_range
    snapshot = await pipeline.get_snapshot()
    await hub.broadcast_atlas_snapshot(snapshot)
    return {"status": "reset", "deleted": len(existing)}


@app.post("/api/demo/seed")
async def demo_seed():
    """Inject demo events for showcase. Idempotent — skips if nodes already exist."""
    pipeline = get_pipeline()

    # Always reset trajectory so the demo starts at EXPLORING
    pipeline.trajectory_tracker.reset()

    existing = await pipeline.vector_store.get_all()
    if len(existing) >= 10:
        # Broadcast the reset trajectory so connected clients update the HUD
        active = pipeline.trajectory_tracker.get_active_segment()
        await hub.broadcast({"type": "active_trajectory", "payload": active.model_dump()})
        return {"status": "skipped", "message": f"Already have {len(existing)} nodes"}

    embed_svc = get_embedding_service()
    # Batch embed for speed
    embeddings = await embed_svc.embed_texts(DEMO_EVENTS)
    results = []
    for text, emb in zip(DEMO_EVENTS, embeddings):
        node = await pipeline.ingest(
            embedding=emb,
            modality="text",
            label=text[:80],
            source="demo",
            metadata={"demo": True},
        )
        results.append(node.id)

    # If atlas didn't auto-init during ingest (not enough nodes for landmark count),
    # force-initialize from all stored embeddings now.
    if not pipeline.atlas.initialized:
        all_nodes = await pipeline.vector_store.get_all()
        embs = [n.embedding for n in all_nodes if n.embedding]
        if len(embs) >= 4:
            pipeline.atlas.initialize_from_embeddings(embs)
            for n in all_nodes:
                if n.embedding:
                    n.position_3d = pipeline.atlas.project(n.embedding)
                    n.cluster_id = pipeline.atlas.assign_cluster(n.embedding)
            await pipeline.vector_store.upsert_batch(all_nodes)
            snapshot = await pipeline.get_snapshot()
            await hub.broadcast_atlas_snapshot(snapshot)

    return {"status": "seeded", "count": len(results)}


@app.post("/api/demo/seed-drifted")
async def demo_seed_drifted():
    """Inject the drifted dataset that shows fixation/drift/forgetting."""
    # Always reset first so the atlas rebuilds from scratch
    await demo_reset()

    pipeline = get_pipeline()
    embed_svc = get_embedding_service()
    embeddings = await embed_svc.embed_texts(DEMO_DRIFTED_EVENTS)
    results = []
    for text, emb in zip(DEMO_DRIFTED_EVENTS, embeddings):
        node = await pipeline.ingest(
            embedding=emb,
            modality="text",
            label=text[:80],
            source="demo-drifted",
            metadata={"demo": True, "drifted": True},
        )
        results.append(node.id)

    if not pipeline.atlas.initialized:
        all_nodes = await pipeline.vector_store.get_all()
        embs = [n.embedding for n in all_nodes if n.embedding]
        if len(embs) >= 4:
            pipeline.atlas.initialize_from_embeddings(embs)
            for n in all_nodes:
                if n.embedding:
                    n.position_3d = pipeline.atlas.project(n.embedding)
                    n.cluster_id = pipeline.atlas.assign_cluster(n.embedding)
            await pipeline.vector_store.upsert_batch(all_nodes)
            snapshot = await pipeline.get_snapshot()
            await hub.broadcast_atlas_snapshot(snapshot)

    return {"status": "seeded-drifted", "count": len(results)}


# ── Helpers ──────────────────────────────────────────────────────

_UUID_RE = re.compile(
    r"^[0-9a-f]{8}-?[0-9a-f]{4}-?[0-9a-f]{4}-?[0-9a-f]{4}-?[0-9a-f]{12}$", re.I
)
_HEX_RE = re.compile(r"^[0-9a-f]{16,}$", re.I)
# Firebase-style IDs, base64url tokens, or any long alphanumeric string without spaces
_GENERATED_ID_RE = re.compile(r"^[A-Za-z0-9_-]{16,}$")

UPLOAD_DIR = Path("uploads")
UPLOAD_DIR.mkdir(exist_ok=True)


def _is_meaningless_name(stem: str) -> bool:
    """Return True if *stem* looks like a UUID, random hex, or generated ID."""
    s = stem.lstrip("_-")
    # Strip macOS / Windows copy suffixes: " copy", " copy 2", " (1)", etc.
    s = re.sub(r"\s+copy(\s+\d+)?$", "", s, flags=re.I)
    s = re.sub(r"\s*\(\d+\)$", "", s)
    s = s.strip()
    if not s:
        return True
    if _UUID_RE.match(s) or _HEX_RE.match(s):
        return True
    # Long alphanumeric strings with no vowel clusters (not real words)
    if _GENERATED_ID_RE.match(s) and len(s) >= 16:
        # Real words have consecutive vowels or consonant-vowel patterns.
        # Count how many 3-letter sequences are pronounceable.
        vowels = sum(1 for c in s.lower() if c in "aeiou")
        ratio = vowels / len(s) if s else 0
        # Very low or very high vowel ratio → likely generated
        if ratio < 0.15 or ratio > 0.7:
            return True
        # Has digits mixed with letters → likely generated
        if any(c.isdigit() for c in s) and any(c.isalpha() for c in s):
            return True
    return False


async def _caption_image(image_bytes: bytes, mime_type: str) -> str:
    """Use Gemini to generate a short caption for an image."""
    try:
        from google import genai as _genai
        from google.genai import types as _types

        client = _genai.Client()
        resp = await client.aio.models.generate_content(
            model="gemini-2.5-flash",
            contents=[
                _types.Part.from_bytes(data=image_bytes, mime_type=mime_type),
                "Describe this image in 3-6 words for use as a filename. "
                "Return ONLY the short description, no punctuation or quotes.",
            ],
        )
        caption = (resp.text or "").strip().rstrip(".")
        # Sanitize for use as a filename
        caption = re.sub(r"[^\w\s-]", "", caption)
        return caption[:60] if caption else "uploaded-image"
    except Exception as exc:
        logger.warning("Image captioning failed: %s", exc)
        return "uploaded-image"


# ── Multimodal Upload ───────────────────────────────────────────


@app.post("/api/events/upload")
async def upload_event(
    file: UploadFile = File(...),
    label: str = Form(""),
    source: str = Form("user"),
):
    """Ingest a file (image, document, audio) as a semantic event."""
    embed_svc = get_embedding_service()
    pipeline = get_pipeline()

    content = await file.read()
    mime = file.content_type or "application/octet-stream"
    fname = file.filename or "upload"
    stem = Path(fname).stem

    # If filename is a UUID / random hex, generate a meaningful name
    if mime.startswith("image/") and (not label) and _is_meaningless_name(stem):
        caption = await _caption_image(content, mime)
        ext = Path(fname).suffix or ".png"
        fname = caption.replace(" ", "-").lower() + ext
        label = caption

    # Persist file so we can serve a thumbnail
    file_id = str(_uuid.uuid4())
    ext = Path(fname).suffix or ""
    saved_name = f"{file_id}{ext}"
    saved_path = UPLOAD_DIR / saved_name
    saved_path.write_bytes(content)

    # Determine modality from MIME
    if mime.startswith("image/"):
        modality = "image"
        embedding = await embed_svc.embed_image(content, mime_type=mime)
    elif mime.startswith("audio/"):
        modality = "audio"
        embedding = await embed_svc.embed_multimodal(text=label or fname, image_bytes=content, mime_type=mime)
    elif mime.startswith("text/") or mime in ("application/pdf", "application/json"):
        modality = "document"
        text_content = content.decode("utf-8", errors="replace")[:2000]
        embedding = await embed_svc.embed_text(text_content)
    else:
        modality = "document"
        embedding = await embed_svc.embed_text(label or fname)

    display_label = label or fname
    thumb_url = f"/api/uploads/{saved_name}"
    node = await pipeline.ingest(
        embedding=embedding,
        modality=modality,
        label=display_label[:80],
        source=source,
        metadata={
            "filename": fname,
            "mime_type": mime,
            "size_bytes": len(content),
            "thumb_url": thumb_url,
        },
    )

    return {
        "node_id": node.id,
        "position_3d": node.position_3d,
        "modality": modality,
        "label": display_label[:80],
        "thumb_url": thumb_url,
    }


@app.get("/api/uploads/{filename}")
async def serve_upload(filename: str):
    """Serve an uploaded file (for thumbnails)."""
    safe_name = Path(filename).name  # prevent path traversal
    fpath = UPLOAD_DIR / safe_name
    if not fpath.exists():
        return {"error": "not found"}
    return FileResponse(fpath)


@app.get("/api/atlas/snapshot")
async def get_snapshot():
    """Get full atlas state for frontend initialization."""
    pipeline = get_pipeline()
    return await pipeline.get_snapshot()


@app.post("/api/nodes/edit")
async def edit_node(edit: NodeEdit):
    """Edit a memory node."""
    pipeline = get_pipeline()
    return await pipeline.edit_node(
        node_id=edit.node_id,
        action=edit.action,
        value=edit.value or "",
    )


@app.get("/api/nodes/search")
async def search_nodes(query: str, top_k: int = 20):
    """Search semantic memory and return results with similarity scores."""
    if not query or not query.strip():
        return {"results": []}
    import numpy as np

    embed_svc = get_embedding_service()
    pipeline = get_pipeline()
    embedding = await embed_svc.embed_text(query)
    nodes = await pipeline.search(embedding=embedding, top_k=top_k)

    query_emb = np.array(embedding)
    query_norm = np.linalg.norm(query_emb) + 1e-9
    results = []
    for n in nodes:
        d = n.model_dump(exclude={"embedding"})
        if n.embedding:
            sim = float(np.dot(query_emb, np.array(n.embedding)) / (query_norm * (np.linalg.norm(n.embedding) + 1e-9)))
        else:
            sim = 0.0
        d["similarity"] = round(sim, 4)
        results.append(d)
    return {"results": results}


@app.get("/api/trajectories")
async def get_trajectories():
    """Get recent trajectory data."""
    pipeline = get_pipeline()
    tracker = pipeline.trajectory_tracker
    return {
        "active": tracker.get_active_segment().model_dump(),
        "segments": [s.model_dump() for s in tracker.segments[-20:]],
        "recent_points": [p.model_dump() for p in tracker.get_recent_trajectory(50)],
    }


@app.get("/api/stats")
async def get_stats():
    """Get system statistics."""
    pipeline = get_pipeline()
    all_nodes = await pipeline.vector_store.get_all()
    return {
        "atlas_initialized": pipeline.atlas.initialized,
        "landmark_count": pipeline.atlas.landmark_count,
        "total_nodes": len(all_nodes),
        "ws_clients": hub.client_count,
        "trajectory_segments": len(pipeline.trajectory_tracker.segments),
    }


# ── Voice (Live API) ─────────────────────────────────────────────


@app.post("/api/voice/token")
async def voice_token():
    """Create an ephemeral token for client-direct Gemini Live API connection."""
    from google import genai as _genai
    from fastapi.responses import JSONResponse

    api_key = settings.google_api_key or os.environ.get("GOOGLE_API_KEY", "")
    if not api_key:
        return JSONResponse(
            status_code=500,
            content={"error": "GOOGLE_API_KEY not configured — required for voice"},
        )

    try:
        # Force Google AI Studio (NOT Vertex AI) — ephemeral tokens only work with AI Studio
        client = _genai.Client(
            api_key=api_key,
            vertexai=False,
            http_options={"api_version": "v1alpha"},
        )
        token = await client.aio.auth_tokens.create(
            config={"uses": 1},
        )
        return {"token": token.name}
    except Exception as e:
        logger.error(f"Failed to create ephemeral token: {e}")
        return JSONResponse(
            status_code=500,
            content={"error": f"Failed to create voice token: {str(e)}"},
        )


# ── ADK Agent Chat ──────────────────────────────────────────────


@app.post("/api/agent/chat")
async def agent_chat(request: dict):
    """Send a message to the ADK agent and stream responses."""
    user_id = request.get("user_id", "default_user")
    session_id = request.get("session_id", "default_session")
    message = request.get("message", "")

    # Ensure session exists
    session = await session_service.get_session(
        app_name=APP_NAME, user_id=user_id, session_id=session_id
    )
    if not session:
        session = await session_service.create_session(
            app_name=APP_NAME, user_id=user_id, session_id=session_id
        )

    # Run ADK agent (the agent can ingest via its ingest_text tool if needed)
    responses = []
    try:
        async for event in runner.run_async(
            user_id=user_id,
            session_id=session_id,
            new_message=types.Content(
                role="user", parts=[types.Part.from_text(text=message)]
            ),
        ):
            if event.is_final_response() and event.content and event.content.parts:
                for part in event.content.parts:
                    if part.text:
                        responses.append(part.text)
    except Exception as e:
        logger.error("Agent chat error: %s", e)
        return {"response": f"Agent error: {type(e).__name__}: {e}", "session_id": session_id}

    return {"response": " ".join(responses) or "(no response)", "session_id": session_id}


# ── WebSocket ───────────────────────────────────────────────────


@app.websocket("/ws")
async def websocket_endpoint(ws: WebSocket):
    """WebSocket endpoint for realtime atlas updates."""
    first_after_idle = await hub.connect(ws)
    try:
        # Reset trajectory on first connection after idle so the HUD
        # doesn't show stale "stabilizing" from a previous session.
        pipeline = get_pipeline()
        if first_after_idle:
            pipeline.trajectory_tracker.reset()

        # Send initial snapshot
        snapshot = await pipeline.get_snapshot()
        await ws.send_json({"type": "atlas_snapshot", "payload": snapshot})

        # Keep connection alive and handle incoming messages
        while True:
            try:
                data = await asyncio.wait_for(ws.receive_json(), timeout=30.0)
                # Handle client commands (e.g., node edits from the 3D UI)
                if data.get("type") == "edit_node":
                    result = await pipeline.edit_node(
                        node_id=data["node_id"],
                        action=data["action"],
                        value=data.get("value", ""),
                    )
                    await ws.send_json({"type": "edit_result", "payload": result})
                elif data.get("type") == "request_snapshot":
                    snapshot = await pipeline.get_snapshot()
                    await ws.send_json({"type": "atlas_snapshot", "payload": snapshot})
            except asyncio.TimeoutError:
                # Send heartbeat
                await ws.send_json({"type": "heartbeat"})
    except WebSocketDisconnect:
        pass
    finally:
        await hub.disconnect(ws)


# ── Run ─────────────────────────────────────────────────────────

# Serve built frontend in production
_static_dir = Path(__file__).parent / "static"
if _static_dir.is_dir():
    app.mount("/", StaticFiles(directory=str(_static_dir), html=True), name="static")

if __name__ == "__main__":
    import uvicorn

    uvicorn.run(app, host=settings.api_host, port=settings.api_port)
