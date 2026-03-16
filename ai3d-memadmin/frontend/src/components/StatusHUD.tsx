/**
 * Top-left status HUD showing connection state and atlas stats.
 * Includes a "Load Demo" button when the atlas is empty.
 */
import { useState } from 'react';
import { useAtlasStore } from '../state/store';

const API_BASE = import.meta.env.VITE_API_URL || '';

export function StatusHUD() {
  const connected = useAtlasStore((s) => s.connected);
  const nodes = useAtlasStore((s) => s.nodes);
  const landmarks = useAtlasStore((s) => s.landmarks);
  const trajectorySegments = useAtlasStore((s) => s.trajectorySegments);
  const [seeding, setSeeding] = useState(false);

  const loadDemo = async () => {
    setSeeding(true);
    try {
      await fetch(`${API_BASE}/api/demo/seed`, { method: 'POST' });
    } catch (e) {
      console.error('Failed to seed demo:', e);
    } finally {
      setSeeding(false);
    }
  };

  return (
    <div style={styles.container}>
      <div style={styles.title}>AI3D memAdmin</div>
      <div style={styles.row}>
        <span style={{ ...styles.dot, backgroundColor: connected ? '#4caf50' : '#f44336' }} />
        {connected ? 'Connected' : 'Disconnected'}
      </div>
      <div style={styles.row}>Nodes: {nodes.size}</div>
      <div style={styles.row}>Landmarks: {landmarks.length}</div>
      <div style={styles.row}>Trajectories: {trajectorySegments.length}</div>
      {connected && (
        <button style={styles.demoBtn} onClick={loadDemo} disabled={seeding}>
          {seeding ? 'Seeding…' : nodes.size === 0 ? '▶ Load Demo' : '↻ Reset Demo'}
        </button>
      )}
    </div>
  );
}

const styles: Record<string, React.CSSProperties> = {
  container: {
    position: 'absolute',
    top: 16,
    left: 16,
    padding: '12px 16px',
    background: 'rgba(10, 10, 15, 0.85)',
    borderRadius: 8,
    border: '1px solid rgba(255,255,255,0.08)',
    fontSize: 12,
    lineHeight: '20px',
    zIndex: 10,
    backdropFilter: 'blur(8px)',
  },
  title: {
    fontSize: 14,
    fontWeight: 700,
    marginBottom: 6,
    color: '#4fc3f7',
    letterSpacing: 1,
  },
  row: {
    display: 'flex',
    alignItems: 'center',
    gap: 6,
    color: '#b0b0b0',
  },
  dot: {
    width: 8,
    height: 8,
    borderRadius: '50%',
    display: 'inline-block',
  },
  demoBtn: {
    marginTop: 8,
    width: '100%',
    padding: '6px 0',
    background: 'rgba(79, 195, 247, 0.15)',
    border: '1px solid rgba(79, 195, 247, 0.3)',
    borderRadius: 6,
    color: '#4fc3f7',
    fontSize: 12,
    fontWeight: 600,
    cursor: 'pointer',
    letterSpacing: 0.5,
  },
};
