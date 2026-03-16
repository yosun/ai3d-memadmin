#!/usr/bin/env bash
# Seed the atlas with sample data for testing.
set -euo pipefail

API_URL="${1:-http://localhost:8080}"

echo "Seeding AI3D memAdmin with sample events…"

EVENTS=(
  "The concept of neural plasticity describes the brain's ability to reorganize itself"
  "Transformer architectures use self-attention mechanisms to process sequential data"
  "Quantum entanglement allows particles to be correlated regardless of distance"
  "The Turing test measures a machine's ability to exhibit intelligent behavior"
  "Reinforcement learning agents learn through trial and error with reward signals"
  "DNA stores genetic information using four nucleotide bases: A, T, G, C"
  "The theory of general relativity describes gravity as curved spacetime"
  "Photosynthesis converts sunlight into chemical energy in plant cells"
  "Convolutional neural networks extract spatial features from image data"
  "The halting problem proves some computational questions are undecidable"
  "Semantic memory stores facts and concepts independent of personal experience"
  "Graph neural networks operate on graph-structured data with message passing"
  "The double-slit experiment demonstrates wave-particle duality"
  "Episodic memory records personal experiences with temporal context"
  "Large language models learn statistical patterns from massive text corpora"
  "Mitochondria are the powerhouses of the cell producing ATP"
  "Attention mechanisms allow models to focus on relevant parts of input"
  "The observer effect in quantum mechanics affects measurement outcomes"
  "Working memory holds information temporarily for cognitive processing"
  "Diffusion models generate data by learning to reverse a noising process"
  "The hippocampus plays a crucial role in consolidating short-term to long-term memory"
  "Vector databases enable efficient similarity search over high-dimensional embeddings"
  "Natural selection drives evolution through differential survival and reproduction"
  "Recurrent neural networks process sequences by maintaining hidden state"
  "The uncertainty principle limits simultaneous knowledge of position and momentum"
  "Procedural memory stores motor skills and habitual actions"
  "Generative adversarial networks use a generator and discriminator in competition"
  "Black holes warp spacetime so severely that nothing can escape their event horizon"
  "Long-term potentiation strengthens synaptic connections through repeated stimulation"
  "Embedding spaces map discrete objects to continuous vector representations"
)

for event in "${EVENTS[@]}"; do
  curl -s -X POST "${API_URL}/api/events" \
    -H "Content-Type: application/json" \
    -d "{\"modality\": \"text\", \"content_text\": \"${event}\", \"source\": \"seed\"}" \
    > /dev/null
  echo "  ✓ ${event:0:60}…"
  sleep 0.3
done

echo ""
echo "Seeded ${#EVENTS[@]} events. Open http://localhost:5173 to view the atlas."
