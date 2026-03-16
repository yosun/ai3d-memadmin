#!/usr/bin/env bash
# Deploy AI3D memAdmin to Google Cloud Run.
#
# Prerequisites:
#   - gcloud CLI authenticated
#   - Docker (or Cloud Build)
#   - A GCP project with Artifact Registry enabled
#
# Usage:
#   ./deploy.sh <GCP_PROJECT_ID> [REGION]

set -euo pipefail

# Ensure we build from the project root (where Dockerfile lives),
# regardless of where the script is invoked from.
SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
PROJECT_ROOT="$(cd "${SCRIPT_DIR}/../.." && pwd)"
cd "${PROJECT_ROOT}"

PROJECT_ID="${1:?Usage: ./deploy.sh <PROJECT_ID> [REGION]}"
REGION="${2:-us-central1}"
SERVICE_NAME="ai3d-memadmin"
REPO="${REGION}-docker.pkg.dev/${PROJECT_ID}/ai3d-memadmin"
IMAGE="${REPO}/${SERVICE_NAME}"

echo "→ Building container image…"
gcloud builds submit \
  --project="${PROJECT_ID}" \
  --tag="${IMAGE}" \
  .

echo "→ Deploying to Cloud Run…"
gcloud run deploy "${SERVICE_NAME}" \
  --project="${PROJECT_ID}" \
  --region="${REGION}" \
  --image="${IMAGE}" \
  --platform=managed \
  --allow-unauthenticated \
  --port=8080 \
  --memory=1Gi \
  --cpu=2 \
  --min-instances=1 \
  --max-instances=5 \
  --set-env-vars="GOOGLE_GENAI_USE_VERTEXAI=True,GOOGLE_CLOUD_PROJECT=${PROJECT_ID},GOOGLE_CLOUD_LOCATION=${REGION},VECTOR_STORE_BACKEND=vertex,EMBEDDING_MODEL=gemini-embedding-2-preview" \
  --session-affinity

echo "✓ Deployed. Run 'gcloud run services describe ${SERVICE_NAME} --region=${REGION} --project=${PROJECT_ID}' for URL."
