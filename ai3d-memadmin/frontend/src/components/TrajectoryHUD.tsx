/**
 * Bottom panel showing trajectory pattern and semantic drift info.
 * When timeline cursor < 1 (scrubbing into the past), derives pattern & drift
 * from the trajectory segments visible at that point in time.
 */
import { useMemo } from 'react';
import { useAtlasStore } from '../state/store';

const PATTERN_LABELS: Record<string, { label: string; color: string; desc: string }> = {
  stabilizing: { label: 'STABILIZING', color: '#4caf50', desc: 'Agent is converging — recent memories cluster tightly around a single topic.' },
  exploring: { label: 'EXPLORING', color: '#ff9800', desc: 'Agent is branching out — each new memory drifts further from the last.' },
  revisiting: { label: 'REVISITING', color: '#2196f3', desc: 'Agent is returning to a previously visited region of semantic space.' },
  modality_transition: { label: 'MODALITY SHIFT', color: '#e91e63', desc: 'Agent switched modalities (e.g. text → image), causing a large semantic jump.' },
};

export function TrajectoryHUD() {
  const activeTrajectory = useAtlasStore((s) => s.activeTrajectory);
  const segments = useAtlasStore((s) => s.trajectorySegments);
  const cursor = useAtlasStore((s) => s.timelineCursor);
  const nodes = useAtlasStore((s) => s.nodes);

  // Compute timeline cutoff timestamp using event-time (same as AtlasScene)
  const cutoff = useMemo(() => {
    const sorted = Array.from(nodes.values())
      .map((n) => n.timestamp)
      .filter((t) => t > 0)
      .sort((a, b) => a - b);
    if (sorted.length === 0) return Infinity;
    if (cursor >= 1) return Infinity;
    const idx = Math.floor(cursor * sorted.length);
    if (idx <= 0) return sorted[0] - 1;
    return sorted[Math.min(idx - 1, sorted.length - 1)];
  }, [nodes, cursor]);

  // When scrubbing (cursor < 1), find the latest segment/active whose points
  // fall within the cutoff. Otherwise use live activeTrajectory.
  const display = useMemo(() => {
    if (cursor >= 0.999 && activeTrajectory) {
      // Live mode — use server state directly
      return activeTrajectory;
    }

    // Collect all segments + active, find the latest one whose last point <= cutoff
    const allSegs = activeTrajectory
      ? [...segments, activeTrajectory]
      : segments;

    let best: typeof activeTrajectory = null;
    let bestTs = -Infinity;
    for (const seg of allSegs) {
      // Filter points within cutoff
      const visible = seg.points.filter((p) => p.timestamp <= cutoff);
      if (visible.length === 0) continue;
      const last = visible[visible.length - 1].timestamp;
      if (last > bestTs) {
        bestTs = last;
        // Build a display segment from visible points only
        best = { ...seg, points: visible };
      }
    }
    return best;
  }, [cursor, activeTrajectory, segments, cutoff]);

  const pattern = display ? PATTERN_LABELS[display.pattern] || PATTERN_LABELS.exploring : null;

  // Count segments visible at this cutoff
  const visibleSegCount = useMemo(() => {
    if (cursor >= 0.999) return segments.length;
    return segments.filter((s) =>
      s.points.some((p) => p.timestamp <= cutoff)
    ).length;
  }, [segments, cursor, cutoff]);

  return (
    <div style={styles.container}>
      <div style={styles.section}>
        <span style={styles.label}>Pattern</span>
        {pattern ? (
          <span
            style={{ ...styles.badge, borderColor: pattern.color, color: pattern.color }}
            title={pattern.desc}
          >
            {pattern.label}
          </span>
        ) : (
          <span style={styles.value}>—</span>
        )}
        {pattern && (
          <span style={styles.desc}>{pattern.desc}</span>
        )}
      </div>
      <div style={styles.section}>
        <span style={styles.label}>Drift</span>
        <span style={styles.value}>
          {display ? display.drift_magnitude.toFixed(4) : '—'}
        </span>
      </div>
      <div style={styles.section}>
        <span style={styles.label}>Points</span>
        <span style={styles.value}>{display?.points.length || 0}</span>
      </div>
      <div style={styles.section}>
        <span style={styles.label}>Segments</span>
        <span style={styles.value}>{visibleSegCount}</span>
      </div>
    </div>
  );
}

const styles: Record<string, React.CSSProperties> = {
  container: {
    position: 'absolute',
    bottom: 120,   // above the TimelineScrubber (which sits at bottom: 60 + ~48px height)
    left: '50%',
    transform: 'translateX(-50%)',
    display: 'flex',
    gap: 24,
    padding: '10px 20px',
    background: 'rgba(10, 10, 15, 0.85)',
    borderRadius: 8,
    border: '1px solid rgba(255,255,255,0.08)',
    fontSize: 12,
    zIndex: 10,
    backdropFilter: 'blur(8px)',
  },
  section: {
    display: 'flex',
    flexDirection: 'column',
    alignItems: 'center',
    gap: 2,
  },
  label: { color: '#666', fontSize: 10, textTransform: 'uppercase', letterSpacing: 1 },
  value: { color: '#ccc', fontWeight: 600 },
  badge: {
    padding: '2px 8px',
    border: '1px solid',
    borderRadius: 4,
    fontSize: 10,
    fontWeight: 700,
    letterSpacing: 1,
  },
  desc: {
    color: '#888',
    fontSize: 10,
    maxWidth: 180,
    textAlign: 'center',
    lineHeight: '1.3',
    marginTop: 2,
  },
};
