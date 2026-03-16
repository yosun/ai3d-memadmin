/**
 * Easter egg: Interactive math tutorial explaining the core algorithms
 * behind the 3D semantic atlas. Uses KaTeX for proper LaTeX rendering.
 * Includes a "Researcher Mode" that shows live atlas statistics.
 */
import { useState, useCallback, useMemo } from 'react';
import katex from 'katex';
import 'katex/dist/katex.min.css';
import { useAtlasStore } from '../state/store';

// ── KaTeX helpers ────────────────────────────────────────────────

const tex = (latex: string, display = false) =>
  katex.renderToString(latex, { displayMode: display, throwOnError: false });

const dtex = (latex: string) => tex(latex, true);

// ── Section data ─────────────────────────────────────────────────

interface Section {
  title: string;
  icon: string;
  content: string;
}

const SECTIONS: Section[] = [
  {
    title: '1. Embeddings',
    icon: '🧬',
    content: `
<p>Every memory (text or image) is converted to a <b>high-dimensional vector</b> by a neural encoder (Gemini Embedding).</p>
<p>For a text input ${tex('\\mathbf{x}')}, the encoder ${tex('f_\\theta')} produces:</p>
<div class="math-block">${dtex('\\mathbf{e} = f_\\theta(\\mathbf{x}) \\in \\mathbb{R}^d')}</div>
<p>where ${tex('d = 3072')} for Gemini Embedding. Each dimension captures a learned semantic feature.</p>
<p><b>Key intuition:</b> Texts about similar topics land <i>close together</i> in this ${tex('d')}-dimensional space.
"Machine learning" and "neural networks" will be nearby, while "cooking recipes" will be far away.</p>
<div class="math-block">${dtex('\\|\\mathbf{e}_{\\text{ml}} - \\mathbf{e}_{\\text{nn}}\\|_2 \\ll \\|\\mathbf{e}_{\\text{ml}} - \\mathbf{e}_{\\text{cook}}\\|_2')}</div>
<p class="try-it">👆 <b>Try it:</b> Add two related memories via the chat and watch them appear close together in the atlas!</p>
`,
  },
  {
    title: '2. Cosine Similarity',
    icon: '📐',
    content: `
<p>We measure how "related" two memories are using <b>cosine similarity</b> — the cosine of the angle between their vectors:</p>
<div class="math-block">${dtex('\\text{sim}(\\mathbf{a}, \\mathbf{b}) = \\frac{\\mathbf{a} \\cdot \\mathbf{b}}{\\|\\mathbf{a}\\|_2 \\cdot \\|\\mathbf{b}\\|_2} = \\frac{\\displaystyle\\sum_{i=1}^{d} a_i b_i}{\\sqrt{\\displaystyle\\sum_{i=1}^{d} a_i^2} \\;\\cdot\\; \\sqrt{\\displaystyle\\sum_{i=1}^{d} b_i^2}}')}</div>
<p>Range: ${tex('[-1, 1]')}. In practice with embeddings, values are in ${tex('[0, 1]')}.</p>
<table class="sim-table">
  <tr><td><b>${tex('\\text{sim} \\geq 0.85')}</b></td><td>Nearly identical meaning</td></tr>
  <tr><td><b>${tex('0.70 \\leq \\text{sim} < 0.85')}</b></td><td>Same topic / related</td></tr>
  <tr><td><b>${tex('0.50 \\leq \\text{sim} < 0.70')}</b></td><td>Loosely related</td></tr>
  <tr><td><b>${tex('\\text{sim} < 0.50')}</b></td><td>Different topics</td></tr>
</table>
<p>The <span style="color:#88ccff">blue edges</span> in the atlas connect nodes with ${tex('\\text{sim} \\geq 0.70')}, with opacity proportional to similarity strength.</p>
<p class="try-it">🔗 <b>Try it:</b> Add "gradient descent" after "neural networks" — watch a bright edge connect them!</p>
`,
  },
  {
    title: '3. PCA Projection',
    icon: '🗺️',
    content: `
<p>3072 dimensions can't be visualized directly! We use <b>Principal Component Analysis (PCA)</b> to project down to 3D.</p>
<p>PCA finds directions of <b>maximum variance</b> in the data. Given centered embedding matrix ${tex('\\mathbf{X} \\in \\mathbb{R}^{n \\times d}')}:</p>
<div class="math-block">${dtex('\\mathbf{X} = \\mathbf{U} \\boldsymbol{\\Sigma} \\mathbf{V}^\\top \\quad \\text{(SVD decomposition)}')}</div>
<div class="math-block">${dtex('\\mathbf{X}_{3\\text{D}} = \\mathbf{X} \\cdot \\mathbf{V}_{:,\\,1:3}')}</div>
<p>We keep the <b>top 3 principal components</b> — the directions explaining the most variance.</p>
<p><b>Landmark PCA:</b> We pick ${tex('k')} landmark embeddings (via K-Means) and compute PCA on those.
New embeddings project via:</p>
<div class="math-block">${dtex('\\mathbf{p}_{3\\text{D}} = (\\mathbf{e} - \\boldsymbol{\\mu}) \\cdot \\mathbf{V}_{:,\\,1:3}')}</div>
<p>where ${tex('\\boldsymbol{\\mu}')} is the landmark centroid. This keeps the projection stable as new memories arrive — no jitter!</p>
<p class="try-it">🌐 <b>Try it:</b> After 4+ memories arrive, the atlas initializes PCA and all nodes re-project to meaningful 3D positions.</p>
`,
  },
  {
    title: '4. K-Means Clustering',
    icon: '🎨',
    content: `
<p>Nodes are colored by <b>cluster</b> — groups of semantically similar memories found via K-Means.</p>
<p>K-Means minimizes within-cluster distances:</p>
<div class="math-block">${dtex('\\underset{\\mathcal{C}}{\\arg\\min} \\; \\sum_{k=1}^{K} \\sum_{\\mathbf{e} \\in \\mathcal{C}_k} \\|\\mathbf{e} - \\boldsymbol{\\mu}_k\\|_2^2')}</div>
<p>where ${tex('\\boldsymbol{\\mu}_k')} is the centroid of cluster ${tex('k')}. We set ${tex('K')} based on the number of landmarks.</p>
<p>In the atlas, <b>convex hulls</b> (transparent volumes) wrap around each cluster —
computed as the minimal convex polyhedron enclosing all nodes with the same cluster ID.</p>
<p class="try-it">🎨 <b>Try it:</b> Add memories about two different topics and see two distinct colored clusters form with separate hulls!</p>
`,
  },
  {
    title: '5. Trajectory Detection',
    icon: '🛤️',
    content: `
<p>As memories arrive, we track the <b>trajectory</b> through embedding space using a sliding window of the last 5 points.</p>
<p>For positions ${tex('\\mathbf{p}_1, \\ldots, \\mathbf{p}_w')} we compute:</p>
<div class="math-block">${dtex('\\text{step}_i = \\|\\mathbf{p}_{i+1} - \\mathbf{p}_i\\|_2')}</div>
<div class="math-block">${dtex('\\bar{s} = \\frac{1}{w} \\sum_{i} \\text{step}_i')}</div>
<table class="sim-table">
  <tr><td style="color:#4caf50"><b>${tex('\\bar{s} < 0.45')}</b></td><td>STABILIZING — converging on a topic</td></tr>
  <tr><td style="color:#ff9800"><b>${tex('\\bar{s} > 0.65')}</b></td><td>EXPLORING — branching out</td></tr>
  <tr><td style="color:#2196f3"><b>${tex('d_{\\text{revisit}} < 0.12')}</b></td><td>REVISITING — returning to past region</td></tr>
  <tr><td style="color:#e91e63"><b>modality change</b></td><td>MODALITY SHIFT — text→image</td></tr>
</table>
<p><b>Drift magnitude</b> = ${tex('\\|\\mathbf{p}_{\\text{last}} - \\mathbf{p}_{\\text{first}}\\|_2')} over the current segment.</p>
<p class="try-it">🛤️ <b>Try it:</b> Add 3+ related memories and watch the pattern shift from EXPLORING to STABILIZING.
The pulsing green convergence sphere appears when stabilizing!</p>
`,
  },
  {
    title: '6. Putting It Together',
    icon: '🧠',
    content: `
<p>The full pipeline for each new memory:</p>
<ol>
  <li><b>Embed:</b> ${tex('\\text{input} \\rightarrow \\mathbb{R}^{3072}')} via Gemini Embedding</li>
  <li><b>Project:</b> ${tex('\\mathbb{R}^{3072} \\rightarrow \\mathbb{R}^3')} via Landmark PCA</li>
  <li><b>Cluster:</b> Assign to nearest K-Means centroid</li>
  <li><b>Edges:</b> Compute ${tex('\\text{sim}(\\cdot, \\cdot)')} vs. all existing nodes</li>
  <li><b>Trajectory:</b> Add point, classify movement pattern</li>
  <li><b>Broadcast:</b> WebSocket push to all connected 3D frontends</li>
</ol>
<p>Everything happens in <b>real time</b> — the mathematical operations above execute
in milliseconds, giving you an instant 3D view of how an AI agent's memory evolves.</p>
<div class="math-block">${dtex('\\text{memory} \\xrightarrow{f_\\theta} \\mathbb{R}^d \\xrightarrow{\\text{PCA}} \\mathbb{R}^3 \\xrightarrow{\\text{cluster}} \\mathcal{C}_k \\xrightarrow{\\text{sim}} \\text{edges} \\xrightarrow{\\text{pattern}} \\mathcal{T}')}</div>
<p class="try-it">🚀 <b>Try it:</b> Use the timeline scrubber to replay the full history and watch the atlas grow!</p>
`,
  },
];

// ── Researcher Mode Panel ────────────────────────────────────────

function ResearcherPanel() {
  const nodes = useAtlasStore((s) => s.nodes);
  const activeTrajectory = useAtlasStore((s) => s.activeTrajectory);
  const trajectorySegments = useAtlasStore((s) => s.trajectorySegments);
  const similarityEdges = useAtlasStore((s) => s.similarityEdges);
  const stats = useAtlasStore((s) => s.stats);

  const computed = useMemo(() => {
    const nodeArr = Array.from(nodes.values());
    const n = nodeArr.length;

    // Cluster breakdown
    const clusterCounts: Record<number, number> = {};
    for (const nd of nodeArr) {
      clusterCounts[nd.cluster_id] = (clusterCounts[nd.cluster_id] || 0) + 1;
    }
    const uniqueClusters = Object.keys(clusterCounts).length;

    // Average pairwise 3D distance (sample up to 10 nodes)
    const pairDists: number[] = [];
    const sampleLimit = Math.min(n, 10);
    for (let i = 0; i < sampleLimit; i++) {
      for (let j = i + 1; j < sampleLimit; j++) {
        const a = nodeArr[i].position_3d;
        const b = nodeArr[j].position_3d;
        const d = Math.sqrt(
          (a[0] - b[0]) ** 2 + (a[1] - b[1]) ** 2 + (a[2] - b[2]) ** 2
        );
        pairDists.push(d);
      }
    }
    const avgDist =
      pairDists.length > 0
        ? pairDists.reduce((a, b) => a + b, 0) / pairDists.length
        : 0;

    // Similarity edge stats
    const edgeCount = similarityEdges.length;
    const avgSim =
      edgeCount > 0
        ? similarityEdges.reduce((a, e) => a + e.similarity, 0) / edgeCount
        : 0;
    const maxSim =
      edgeCount > 0
        ? Math.max(...similarityEdges.map((e) => e.similarity))
        : 0;

    // Trajectory
    const pattern = activeTrajectory?.pattern ?? '—';
    const drift = activeTrajectory?.drift_magnitude ?? 0;
    const trajPoints = activeTrajectory?.points.length ?? 0;
    const totalSegments = trajectorySegments.length;

    // Recent step distances
    const pts = activeTrajectory?.points ?? [];
    const recentSteps: number[] = [];
    for (let i = Math.max(0, pts.length - 5); i < pts.length - 1; i++) {
      const a = pts[i].position_3d;
      const b = pts[i + 1].position_3d;
      recentSteps.push(
        Math.sqrt(
          (a[0] - b[0]) ** 2 + (a[1] - b[1]) ** 2 + (a[2] - b[2]) ** 2
        )
      );
    }

    // Modalities
    const modalities: Record<string, number> = {};
    for (const nd of nodeArr) {
      modalities[nd.modality] = (modalities[nd.modality] || 0) + 1;
    }

    return {
      n,
      uniqueClusters,
      clusterCounts,
      avgDist,
      edgeCount,
      avgSim,
      maxSim,
      pattern,
      drift,
      trajPoints,
      totalSegments,
      recentSteps,
      modalities,
      atlasInit: stats.atlasInitialized,
      landmarkCount: stats.landmarkCount,
    };
  }, [nodes, activeTrajectory, trajectorySegments, similarityEdges, stats]);

  const row = (label: string, value: string | number) => (
    <div style={researcherStyles.row}>
      <span style={researcherStyles.label}>{label}</span>
      <span style={researcherStyles.value}>{value}</span>
    </div>
  );

  const patternColor: Record<string, string> = {
    stabilizing: '#4caf50',
    exploring: '#ff9800',
    revisiting: '#2196f3',
    modality_transition: '#e91e63',
  };

  return (
    <div style={researcherStyles.container}>
      <div style={researcherStyles.header}>
        <span style={researcherStyles.headerIcon}>🔬</span>
        <span>Live Atlas Statistics</span>
      </div>

      <div style={researcherStyles.section}>
        <div style={researcherStyles.sectionTitle}>Embedding Space</div>
        {row('Embedding dim', 'd = 3072')}
        {row('Projection dim', '3 (PCA)')}
        {row('Total nodes', computed.n)}
        {row('Landmarks', computed.landmarkCount)}
        {row('Atlas initialized', computed.atlasInit ? 'Yes' : 'No')}
      </div>

      <div style={researcherStyles.section}>
        <div style={researcherStyles.sectionTitle}>Clustering</div>
        {row('Unique clusters', computed.uniqueClusters)}
        {Object.entries(computed.clusterCounts).map(([cid, count]) => (
          <div key={cid} style={researcherStyles.row}>
            <span style={researcherStyles.label}>
              Cluster {cid}
            </span>
            <span style={researcherStyles.value}>{count} nodes</span>
          </div>
        ))}
      </div>

      <div style={researcherStyles.section}>
        <div style={researcherStyles.sectionTitle}>Distances & Similarity</div>
        {row('Avg 3D pairwise dist', computed.avgDist.toFixed(3))}
        {row('Similarity edges', computed.edgeCount)}
        {row('Avg similarity', computed.avgSim.toFixed(4))}
        {row('Max similarity', computed.maxSim.toFixed(4))}
      </div>

      <div style={researcherStyles.section}>
        <div style={researcherStyles.sectionTitle}>Trajectory</div>
        <div style={researcherStyles.row}>
          <span style={researcherStyles.label}>Current pattern</span>
          <span
            style={{
              ...researcherStyles.value,
              color: patternColor[computed.pattern] ?? '#888',
              fontWeight: 700,
            }}
          >
            {computed.pattern.toUpperCase()}
          </span>
        </div>
        {row('Drift magnitude', computed.drift.toFixed(4))}
        {row('Active segment points', computed.trajPoints)}
        {row('Total segments', computed.totalSegments)}
        {computed.recentSteps.length > 0 && (
          <div style={researcherStyles.row}>
            <span style={researcherStyles.label}>Recent steps</span>
            <span style={researcherStyles.value}>
              [{computed.recentSteps.map((s) => s.toFixed(3)).join(', ')}]
            </span>
          </div>
        )}
      </div>

      <div style={researcherStyles.section}>
        <div style={researcherStyles.sectionTitle}>Modalities</div>
        {Object.entries(computed.modalities).map(([mod, count]) => (
          <div key={mod} style={researcherStyles.row}>
            <span style={researcherStyles.label}>{mod}</span>
            <span style={researcherStyles.value}>{count}</span>
          </div>
        ))}
      </div>
    </div>
  );
}

const researcherStyles: Record<string, React.CSSProperties> = {
  container: {
    background: 'rgba(0,0,0,0.4)',
    borderRadius: 8,
    border: '1px solid rgba(136,204,255,0.15)',
    padding: 0,
    overflow: 'hidden',
  },
  header: {
    display: 'flex',
    alignItems: 'center',
    gap: 8,
    padding: '10px 14px',
    background: 'rgba(136,204,255,0.08)',
    borderBottom: '1px solid rgba(136,204,255,0.12)',
    color: '#88ccff',
    fontSize: 12,
    fontWeight: 700,
    letterSpacing: 0.5,
  },
  headerIcon: { fontSize: 14 },
  section: {
    padding: '8px 14px',
    borderBottom: '1px solid rgba(255,255,255,0.04)',
  },
  sectionTitle: {
    fontSize: 10,
    fontWeight: 700,
    color: '#666',
    textTransform: 'uppercase',
    letterSpacing: 1,
    marginBottom: 4,
  },
  row: {
    display: 'flex',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: '2px 0',
    fontSize: 11.5,
  },
  label: { color: '#999' },
  value: { color: '#ccc', fontFamily: 'Menlo, Consolas, monospace', fontSize: 11 },
};

// ── Component ────────────────────────────────────────────────────

export function MathTutorial() {
  const [open, setOpen] = useState(false);
  const [activeIdx, setActiveIdx] = useState(0);
  const [researcherMode, setResearcherMode] = useState(false);
  const toggle = useCallback(() => setOpen((v) => !v), []);

  if (!open) {
    return (
      <button style={styles.easterEggBtn} onClick={toggle} title="Math tutorial">
        ∑
      </button>
    );
  }

  const section = SECTIONS[activeIdx];

  return (
    <div style={styles.overlay}>
      <div style={styles.panel}>
        {/* Header */}
        <div style={styles.header}>
          <span style={styles.headerTitle}>The Math Behind the Atlas</span>
          <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            <button
              style={{
                ...styles.researcherToggle,
                ...(researcherMode ? styles.researcherToggleActive : {}),
              }}
              onClick={() => setResearcherMode((v) => !v)}
              title="Toggle researcher mode"
            >
              🔬 Researcher
            </button>
            <button style={styles.closeBtn} onClick={toggle}>×</button>
          </div>
        </div>

        {/* Section tabs */}
        <div style={styles.tabs}>
          {SECTIONS.map((s, i) => (
            <button
              key={i}
              style={{
                ...styles.tab,
                ...(i === activeIdx ? styles.tabActive : {}),
              }}
              onClick={() => setActiveIdx(i)}
            >
              {s.icon} {s.title}
            </button>
          ))}
        </div>

        {/* Body: content + optional researcher panel */}
        <div style={styles.body}>
          <div
            style={{
              ...styles.content,
              flex: researcherMode ? '1 1 55%' : '1 1 100%',
            }}
            dangerouslySetInnerHTML={{ __html: section.content }}
          />
          {researcherMode && (
            <div style={styles.researcherSide}>
              <ResearcherPanel />
            </div>
          )}
        </div>

        {/* Nav */}
        <div style={styles.nav}>
          <button
            style={styles.navBtn}
            disabled={activeIdx === 0}
            onClick={() => setActiveIdx((i) => i - 1)}
          >
            ← Prev
          </button>
          <span style={styles.navPage}>
            {activeIdx + 1} / {SECTIONS.length}
          </span>
          <button
            style={styles.navBtn}
            disabled={activeIdx === SECTIONS.length - 1}
            onClick={() => setActiveIdx((i) => i + 1)}
          >
            Next →
          </button>
        </div>
      </div>
    </div>
  );
}

// ── Styles ───────────────────────────────────────────────────────

const styles: Record<string, React.CSSProperties> = {
  easterEggBtn: {
    position: 'absolute',
    bottom: 16,
    right: 16,
    width: 36,
    height: 36,
    borderRadius: '50%',
    border: '1px solid rgba(255,255,255,0.15)',
    background: 'rgba(10, 10, 15, 0.8)',
    color: '#88ccff',
    fontSize: 18,
    cursor: 'pointer',
    zIndex: 20,
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    backdropFilter: 'blur(6px)',
    transition: 'transform 0.2s, border-color 0.2s',
  },
  overlay: {
    position: 'absolute',
    inset: 0,
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    zIndex: 100,
    background: 'rgba(0,0,0,0.5)',
    backdropFilter: 'blur(4px)',
  },
  panel: {
    width: '92%',
    maxWidth: 960,
    maxHeight: '88vh',
    background: 'rgba(12, 12, 18, 0.97)',
    borderRadius: 12,
    border: '1px solid rgba(255,255,255,0.1)',
    display: 'flex',
    flexDirection: 'column',
    overflow: 'hidden',
  },
  header: {
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'space-between',
    padding: '14px 20px',
    borderBottom: '1px solid rgba(255,255,255,0.08)',
  },
  headerTitle: {
    color: '#88ccff',
    fontSize: 16,
    fontWeight: 700,
    letterSpacing: 0.5,
  },
  researcherToggle: {
    background: 'rgba(255,255,255,0.04)',
    border: '1px solid rgba(255,255,255,0.1)',
    borderRadius: 6,
    padding: '4px 10px',
    fontSize: 11,
    color: '#888',
    cursor: 'pointer',
    transition: 'all 0.15s',
  },
  researcherToggleActive: {
    background: 'rgba(136,204,255,0.15)',
    borderColor: '#88ccff',
    color: '#88ccff',
  },
  closeBtn: {
    background: 'none',
    border: 'none',
    color: '#888',
    fontSize: 22,
    cursor: 'pointer',
    padding: '0 4px',
  },
  tabs: {
    display: 'flex',
    flexWrap: 'wrap',
    gap: 4,
    padding: '10px 16px 6px',
    borderBottom: '1px solid rgba(255,255,255,0.06)',
  },
  tab: {
    background: 'rgba(255,255,255,0.04)',
    border: '1px solid transparent',
    borderRadius: 6,
    padding: '5px 10px',
    fontSize: 11,
    color: '#aaa',
    cursor: 'pointer',
    transition: 'all 0.15s',
  },
  tabActive: {
    background: 'rgba(136,204,255,0.12)',
    borderColor: '#88ccff',
    color: '#88ccff',
  },
  body: {
    flex: 1,
    display: 'flex',
    overflow: 'hidden',
    minHeight: 0,
  },
  content: {
    overflow: 'auto',
    padding: '16px 24px',
    color: '#ccc',
    fontSize: 13.5,
    lineHeight: '1.7',
  },
  researcherSide: {
    flex: '0 0 320px',
    overflow: 'auto',
    padding: '12px',
    borderLeft: '1px solid rgba(255,255,255,0.06)',
  },
  nav: {
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'space-between',
    padding: '10px 20px',
    borderTop: '1px solid rgba(255,255,255,0.08)',
  },
  navBtn: {
    background: 'rgba(255,255,255,0.06)',
    border: '1px solid rgba(255,255,255,0.1)',
    borderRadius: 6,
    padding: '6px 14px',
    color: '#88ccff',
    fontSize: 12,
    cursor: 'pointer',
  },
  navPage: {
    color: '#666',
    fontSize: 11,
  },
};

// ── Inject scoped CSS for content HTML ───────────────────────────
if (typeof document !== 'undefined' && !document.querySelector('[data-math-tutorial-styles]')) {
  const styleEl = document.createElement('style');
  styleEl.setAttribute('data-math-tutorial-styles', '1');
  styleEl.textContent = `
    .math-block {
      background: rgba(136,204,255,0.07);
      border: 1px solid rgba(136,204,255,0.15);
      border-radius: 6px;
      padding: 10px 16px;
      margin: 10px 0;
      text-align: center;
      overflow-x: auto;
    }
    .math-block .katex { font-size: 1.1em; }
    .sim-table {
      width: 100%;
      border-collapse: collapse;
      margin: 10px 0;
      font-size: 12.5px;
    }
    .sim-table td {
      padding: 6px 10px;
      border-bottom: 1px solid rgba(255,255,255,0.06);
    }
    .sim-table tr:last-child td { border-bottom: none; }
    .sim-table .katex { font-size: 0.95em; }
    .try-it {
      background: rgba(76,175,80,0.1);
      border-left: 3px solid #4caf50;
      padding: 8px 12px;
      margin: 10px 0;
      border-radius: 0 6px 6px 0;
      font-size: 12.5px;
      color: #aaa;
    }
  `;
  document.head.appendChild(styleEl);
}
