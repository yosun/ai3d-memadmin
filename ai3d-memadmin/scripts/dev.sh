#!/usr/bin/env bash
# Local development runner.
# Starts: Qdrant (Docker), Backend, Frontend dev server.
set -euo pipefail

SCRIPT_DIR="$(cd "$(dirname "$0")/.." && pwd)"
cd "$SCRIPT_DIR"

echo "=== AI3D memAdmin — Local Dev ==="

# ── 1. Start Qdrant if not running ──
if ! docker ps --format '{{.Names}}' | grep -q 'qdrant-memadmin'; then
  echo "→ Starting Qdrant…"
  docker run -d \
    --name qdrant-memadmin \
    -p 6333:6333 \
    -p 6334:6334 \
    qdrant/qdrant:latest
  echo "  Qdrant started on :6333"
else
  echo "  Qdrant already running"
fi

# ── 2. Install Python deps ──
if [ ! -d ".venv" ]; then
  echo "→ Creating Python virtualenv…"
  python3 -m venv .venv
fi
source .venv/bin/activate
echo "→ Installing Python dependencies…"
pip install -q -e ".[dev]"

# ── 3. Copy env if needed ──
if [ ! -f ".env" ]; then
  cp .env.example .env
  echo "→ Created .env from .env.example — edit it with your GOOGLE_API_KEY"
fi

# ── 4. Start backend ──
echo "→ Starting backend on :8080…"
uvicorn server:app --host 0.0.0.0 --port 8080 --reload &
BACKEND_PID=$!

# ── 5. Install and start frontend ──
echo "→ Installing frontend dependencies…"
cd frontend
npm install --silent
echo "→ Starting frontend on :5173…"
npm run dev &
FRONTEND_PID=$!
cd ..

echo ""
echo "=== Running ==="
echo "  Backend:  http://localhost:8080"
echo "  Frontend: http://localhost:5173"
echo "  Qdrant:   http://localhost:6333/dashboard"
echo ""
echo "Press Ctrl+C to stop all."

trap "kill $BACKEND_PID $FRONTEND_PID 2>/dev/null; exit" INT TERM
wait
