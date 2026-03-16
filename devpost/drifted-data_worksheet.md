# Drifted Data Worksheet

## How to Diagnose and Fix a Drifted AI Agent Memory Atlas

> This worksheet uses real thresholds and algorithms from AI3D memAdmin.
> Follow it step-by-step to rehabilitate a fixated, drifted, or forgetful agent.

---

## 1. Diagnose: Is the Agent Drifting?

### Visual indicators (3-second check)

| Signal | What to Look For | Healthy | Drifted |
|--------|-----------------|---------|---------|
| **Cluster spread** | How many distinct clusters in the atlas? | 5–7 clusters across 3D space | 1–2 tight clusters |
| **Trajectory pattern** | TrajectoryHUD bottom center | EXPLORING | STABILIZING |
| **Convergence sphere** | Green pulsing sphere around a cluster | Absent | Present (wraps the fixation) |
| **Similarity edges** | Lines connecting related nodes | Sparse, cross-cluster | Dense, intra-cluster spaghetti |

### Quantitative check (atlas stats)

Use **Agent Chat** or **voice** to ask: *"What are the atlas stats?"*

Or call the API:
```bash
curl https://YOUR_URL/api/stats
```

Key metrics:
- **Cluster distribution** — If one cluster holds > 50% of all nodes, the agent is fixated.
- **Trajectory avg_step** — Below **0.45** means STABILIZING (fixated). Above **0.65** means EXPLORING (healthy).
- **Drift score** — The average step distance over the last 5 projected positions.

### The thresholds (from `backend/trajectories/tracker.py`)

| Pattern | Condition | Meaning |
|---------|-----------|---------|
| EXPLORING | avg_step > **0.65** | Healthy — broad, diverse retrieval |
| STABILIZING | avg_step < **0.45** | Fixated — agent is stuck on one topic |
| REVISITING | distance to older point < **0.12** | Looping — agent is circling back |
| MODALITY SHIFT | last 2 points share a new modality | Input type changed (text → image) |

Window size: **5 most recent points** (3D positions from Landmark PCA projection).

---

## 2. Quantify: How Bad Is It?

### Count the imbalance

Load the drifted dataset (`⚠ Drifted` button) to see a reference example:

| Category | Count | % of Total | Semantic Range |
|----------|-------|-----------|----------------|
| Broad science | 3 | 15% | Scattered — biology, climate, quantum |
| ML-adjacent drift | 4 | 20% | Converging — ML for science → transformers |
| ML optimization fixation | 13 | 65% | Collapsed — all within optimization cluster |
| **Total** | **20** | **100%** | |

**Rule of thumb:** If the largest topic cluster holds **> 40%** of all memories, the agent is fixated.

### Cluster formula

AI3D memAdmin auto-detects clusters using:

$$n_{clusters} = \min\!\bigl(7,\; \max(2,\; \lfloor n_{samples} / 3 \rfloor)\bigr)$$

| Total nodes | Clusters (auto-k) | Notes |
|-------------|-------------------|-------|
| 6 | 2 | Minimum |
| 15 | 5 | |
| 20 | 6 | Drifted dataset |
| 21+ | 7 | Maximum |
| 25 | 7 | Diverse demo dataset |

With drifted data, auto-k produces 6 clusters — but **most will be nearly empty** because the embeddings are so similar. Visual inspection shows 1–2 dominant clusters.

---

## 3. Determine Adjacent Subjects

Adjacent subjects are topics that are **semantically near** the fixated cluster but **different enough** to pull the agent outward.

### Method 1: Semantic search from the edge

Search for queries that are *tangentially related* to the fixation topic:

```
# If fixated on ML optimization, search for:
"applications of machine learning in biology"     # bridges ML → biology
"history of mathematical optimization"            # bridges optimization → mathematics
"cognitive science and learning theory"            # bridges learning → psychology
```

Look for results with **cosine similarity 0.50–0.70** to the fixated cluster centroid. This is the "adjacent zone":

| Cosine Similarity | Relationship | Action |
|------------------|-------------|--------|
| > 0.85 | Same topic (redundant) | Skip — adding more won't help |
| 0.70 – 0.85 | Closely related | Useful for gentle rebalancing |
| 0.50 – 0.70 | **Adjacent** | **Best for breaking fixation** |
| 0.30 – 0.50 | Distantly related | Good for diversity, not bridging |
| < 0.30 | Unrelated | Random injection — effective but jarring |

**Note:** Similarity edges in the atlas appear at cosine ≥ **0.70**. Adjacent subjects (0.50–0.70) will land *near* the cluster but *without direct edges* — visually, they appear in the gap between clusters.

### Method 2: Cluster gap analysis

Look at the 3D atlas and identify **empty regions** — areas with no nodes. These represent forgotten topics. The fix should inject memories into those gaps.

For the drifted dataset, empty regions include:
- Arts / Music / Literature (completely absent)
- Food / Cooking (completely absent)
- History / Philosophy (completely absent)
- Hands-on crafts (completely absent)

### Method 3: Ask the agent

Type into Agent Chat:
> "Search for memories about music. How many results do you find? What about cooking? History? Art?"

If the answer is zero for entire categories, the agent has **forgotten** those domains.

---

## 4. Estimate How Many Data Points Are Needed

### The rebalancing formula

To bring the largest cluster below the 40% fixation threshold:

$$n_{inject} = n_{fixated} - 0.4 \times (n_{total} + n_{inject})$$

Solving for $n_{inject}$:

$$n_{inject} = \frac{n_{fixated} - 0.4 \times n_{total}}{1.4}$$

### Worked example: Drifted dataset

- $n_{total} = 20$
- $n_{fixated} = 13$ (the ML optimization cluster)
- Target: largest cluster ≤ 40%

$$n_{inject} = \frac{13 - 0.4 \times 20}{1.4} = \frac{13 - 8}{1.4} = \frac{5}{1.4} \approx 4$$

**Minimum 4 cross-domain memories** to bring the fixated cluster below 40%.

But we want EXPLORING (avg_step > 0.65), not just rebalancing. For trajectory recovery:

### Trajectory recovery estimate

The trajectory classifier uses a **5-point sliding window**. To shift from STABILIZING to EXPLORING, at least **3 of the last 5 points** must have step distances > 0.65.

This means injecting **3–5 cross-domain memories in sequence**, each semantically distant from the previous one. The step distance between consecutive cross-domain memories will be high (typically 0.8–1.2 in normalized PCA space), pushing avg_step above 0.65.

### Recommended injection counts by severity

| Imbalance Level | Largest Cluster % | Inject (rebalance) | Inject (trajectory fix) | Total Recommended |
|----------------|-------------------|--------------------|-----------------------|-------------------|
| Mild | 40–50% | 2–3 | 3 | **5** |
| Moderate | 50–65% | 4–6 | 3–4 | **7–8** |
| Severe (drifted demo) | 65%+ | 5–8 | 4–5 | **8–10** |
| Extreme | 80%+ | 8–12 | 5 | **12–15** |

### Distribution of injected memories

Don't inject all memories into one new topic — that just creates a *different* fixation. Distribute across **3–5 distinct domains**:

| Injection Strategy | Example (fixing ML fixation) |
|-------------------|------------------------------|
| 2 adjacent (0.50–0.70 cosine) | "Cognitive science of learning", "History of mathematics" |
| 2 bridge (0.30–0.50 cosine) | "Renaissance art techniques", "Jazz improvisation theory" |
| 2 distant (< 0.30 cosine) | "Sourdough bread baking", "Ancient Roman history" |

This creates a **gradient** from the fixation cluster outward, preventing a jarring disconnect while ensuring genuine diversity.

---

## 5. Inject the Fix

### Option A: Manual injection (Event Input)

Type each memory into the **Event Input** panel. Watch each node materialize in the atlas. Observe the trajectory indicator after each injection.

Example injection sequence for the drifted dataset:
1. `"The influence of Renaissance painting on modern generative art"` (adjacent to ML)
2. `"Jazz improvisation and the mathematics of musical harmony"` (bridges math → music)
3. `"Fermentation science for kimchi and sourdough"` (distant — food science)
4. `"Stoic philosophy and Marcus Aurelius on self-regulation"` (distant — philosophy)
5. `"Japanese woodworking joints and hand tool techniques"` (distant — crafts)

### Option B: Voice injection

Click the microphone and say:
> "Ingest a new memory: The influence of Renaissance painting on modern generative art"

Repeat for each memory. The agent will confirm each injection and you can watch the atlas reshape in real time.

### Option C: API batch injection

```bash
curl -X POST https://YOUR_URL/api/events/batch \
  -H "Content-Type: application/json" \
  -d '[
    {"content_text": "The influence of Renaissance painting on modern generative art", "modality": "text", "source": "fix"},
    {"content_text": "Jazz improvisation and the mathematics of musical harmony", "modality": "text", "source": "fix"},
    {"content_text": "Fermentation science for kimchi and sourdough", "modality": "text", "source": "fix"},
    {"content_text": "Stoic philosophy and Marcus Aurelius on self-regulation", "modality": "text", "source": "fix"},
    {"content_text": "Japanese woodworking joints and hand tool techniques", "modality": "text", "source": "fix"}
  ]'
```

---

## 6. Annotate the Fixated Nodes

After injecting diversity, flag the fixated nodes so the agent deprioritizes them in future searches.

### Behavioral annotation keywords

These keywords trigger automatic deprioritization in `search_memory` results:

| Keyword | Effect |
|---------|--------|
| `review` | Pushed to end of search results |
| `fixation` | Pushed to end of search results |
| `deprioritize` | Pushed to end of search results |
| `duplicate` | Pushed to end of search results |
| `flagged` | Pushed to end of search results |

### How to annotate

1. **Click a fixated node** in the atlas → NodeInspector opens
2. Type: `review: fixation risk — part of ML optimization cluster` → click **Annotate**
3. Repeat for the most redundant nodes (you don't need to annotate all 13 — the 5–7 most similar ones are enough)

Or via Agent Chat:
> "Search for 'gradient descent'. Annotate the first result with 'review: fixation — too many optimization memories'"

Or via voice:
> "Search for gradient descent and annotate the top result with 'review: fixation'"

---

## 7. Verify the Fix

### Checklist

- [ ] **Trajectory indicator** → Should read **EXPLORING** (not STABILIZING)
- [ ] **Convergence sphere** → Should have **disappeared**
- [ ] **Cluster count** → Should show **4–7 distinct clusters** (not 1–2)
- [ ] **Largest cluster** → Should hold **< 40%** of all nodes
- [ ] **Semantic search diversity** → Searching for a broad term should return results from multiple domains
- [ ] **Agent self-check** → Ask: *"Are there any fixation patterns in the current memory?"*

### Before / After comparison

Use the built-in dataset buttons:

1. Click **⚠ Drifted** → observe the collapsed atlas (the "before")
2. Click **▶ Demo** → observe the healthy atlas (the "after")
3. Your fixed atlas should look more like the demo than the drifted

### Timeline replay

Use the **Timeline Scrubber** to replay the fix:
- Drag the slider left to rewind
- Watch the fixation form (drifted data)
- Watch the diversity injections land
- Watch the trajectory recover from STABILIZING → EXPLORING
- This visual replay is your incident report

---

## Quick Reference Card

```
DIAGNOSIS
  Fixated?     → TrajectoryHUD shows STABILIZING (avg_step < 0.45)
  How bad?     → Largest cluster > 40% of nodes
  What's missing? → Empty regions in 3D atlas = forgotten topics

ADJACENT SUBJECTS
  Sweet spot   → cosine similarity 0.50–0.70 to fixated cluster
  Too close    → > 0.70 (won't help, adds to the problem)
  Too far      → < 0.30 (helps diversity, doesn't bridge)

DATA POINTS NEEDED
  Formula      → n_inject = (n_fixated - 0.4 × n_total) / 1.4
  Trajectory   → Inject 3–5 cross-domain memories in sequence
  Distribution → Spread across 3–5 distinct domains

FIX
  1. Inject adjacent memories (bridges OUT from fixation)
  2. Inject distant memories (fills empty atlas regions)
  3. Annotate fixated nodes with "review: fixation"
  4. Verify trajectory → EXPLORING, clusters → 4–7

KEYWORDS THAT DEPRIORITIZE
  review | fixation | deprioritize | duplicate | flagged
```

---

*Generated from AI3D memAdmin codebase — thresholds, formulas, and keywords match the deployed system.*
