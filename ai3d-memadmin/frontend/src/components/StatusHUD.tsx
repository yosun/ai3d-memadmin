/**
 * Top-left status HUD showing connection state and atlas stats.
 * Includes buttons for loading demo datasets and resetting.
 */
import { useState } from 'react';
import { useAtlasStore } from '../state/store';

const API_BASE = import.meta.env.VITE_API_URL || '';

export function StatusHUD() {
  const connected = useAtlasStore((s) => s.connected);
  const nodes = useAtlasStore((s) => s.nodes);
  const landmarks = useAtlasStore((s) => s.landmarks);
  const trajectorySegments = useAtlasStore((s) => s.trajectorySegments);
  const [loading, setLoading] = useState<string | null>(null);

  const seedData = async (endpoint: string) => {
    setLoading(endpoint);
    try {
      if (nodes.size > 0) {
        await fetch(`${API_BASE}/api/demo/reset`, { method: 'POST' });
        await new Promise((r) => setTimeout(r, 300));
      }
      await fetch(`${API_BASE}/api/demo/${endpoint}`, { method: 'POST' });
    } catch (e) {
      console.error(`Failed to load ${endpoint}:`, e);
    } finally {
      setLoading(null);
    }
  };

  const resetData = async () => {
    setLoading('reset');
    try {
      await fetch(`${API_BASE}/api/demo/reset`, { method: 'POST' });
    } catch (e) {
      console.error('Failed to reset:', e);
    } finally {
      setLoading(null);
    }
  };

  const isEmpty = nodes.size === 0;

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
        <div style={styles.btnGroup}>
          <button
            style={{ ...styles.demoBtn, ...styles.driftedBtn }}
            onClick={() => seedData('seed-drifted')}
            disabled={!!loading}
          >
            {loading === 'seed-drifted' ? 'Loading…' : '⚠ Drifted'}
          </button>
          <button
            style={styles.demoBtn}
            onClick={() => seedData('seed')}
            disabled={!!loading}
          >
            {loading === 'seed' ? 'Loading…' : '▶ Demo'}
          </button>
          {!isEmpty && (
            <button
              style={{ ...styles.demoBtn, ...styles.resetBtn }}
              onClick={resetData}
              disabled={!!loading}
            >
              {loading === 'reset' ? 'Clearing…' : '↻ Reset'}
            </button>
          )}
        </div>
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
  btnGroup: {
    marginTop: 8,
    display: 'flex',
    gap: 4,
  },
  demoBtn: {
    flex: 1,
    padding: '6px 0',
    background: 'rgba(79, 195, 247, 0.15)',
    border: '1px solid rgba(79, 195, 247, 0.3)',
    borderRadius: 6,
    color: '#4fc3f7',
    fontSize: 11,
    fontWeight: 600,
    cursor: 'pointer',
    letterSpacing: 0.5,
  },
  driftedBtn: {
    background: 'rgba(255, 152, 0, 0.15)',
    border: '1px solid rgba(255, 152, 0, 0.3)',
    color: '#ff9800',
  },
  resetBtn: {
    background: 'rgba(244, 67, 54, 0.15)',
    border: '1px solid rgba(244, 67, 54, 0.3)',
    color: '#f44336',
  },
};
