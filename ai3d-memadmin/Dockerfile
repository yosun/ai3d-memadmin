# ── Frontend build stage ───────────────────────────────────────

FROM node:20-slim AS frontend-build

WORKDIR /app/frontend
COPY frontend/package.json frontend/package-lock.json ./
RUN npm ci
COPY frontend/ .
RUN npm run build

# ── Final image ────────────────────────────────────────────────

FROM python:3.11-slim

WORKDIR /app

RUN pip install --no-cache-dir uv

# Copy all source first so editable install works
COPY pyproject.toml .
COPY backend/ backend/
COPY adk_app/ adk_app/
COPY server.py .

RUN uv pip install --system -e ".[vertex]"

# Writable upload directory for thumbnails
RUN mkdir -p /app/uploads

# Copy built frontend
COPY --from=frontend-build /app/frontend/dist /app/static

ENV PORT=8080
ENV API_HOST=0.0.0.0
ENV API_PORT=8080
ENV PYTHONUNBUFFERED=1

EXPOSE 8080

CMD ["python", "-m", "uvicorn", "server:app", "--host", "0.0.0.0", "--port", "8080"]
