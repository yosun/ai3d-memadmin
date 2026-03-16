/**
 * Timeline scrubber — slide through node history and watch trajectories evolve.
 * Sits at the bottom of the viewport. Keyboard: Space = play/pause, arrows = step.
 */
import { useCallback, useEffect, useRef } from 'react';
import { useAtlasStore } from '../state/store';

export function TimelineScrubber() {
  const cursor = useAtlasStore((s) => s.timelineCursor);
  const playing = useAtlasStore((s) => s.timelinePlaying);
  const speed = useAtlasStore((s) => s.timelineSpeed);
  const nodes = useAtlasStore((s) => s.nodes);
  const setCursor = useAtlasStore((s) => s.setTimelineCursor);
  const setPlaying = useAtlasStore((s) => s.setTimelinePlaying);
  const setSpeed = useAtlasStore((s) => s.setTimelineSpeed);

  const animRef = useRef<number>(0);
  const lastT = useRef<number>(0);

  // Compute event-time: each node gets equal spacing on the timeline
  const sorted = Array.from(nodes.values())
    .map((n) => n.timestamp)
    .filter((t) => t > 0)
    .sort((a, b) => a - b);
  const nodeCount = sorted.length;

  // How many nodes are visible at current cursor position (event-time)
  const visibleCount = cursor >= 1
    ? nodeCount
    : Math.max(0, Math.floor(cursor * nodeCount));

  // Animation loop
  useEffect(() => {
    if (!playing) return;
    lastT.current = performance.now();

    const tick = (now: number) => {
      const dt = (now - lastT.current) / 1000; // seconds
      lastT.current = now;
      const store = useAtlasStore.getState();
      // Advance cursor: traverse full range in ~10s at speed=1
      const step = (dt * store.timelineSpeed) / 10;
      const next = store.timelineCursor + step;
      if (next >= 1) {
        store.setTimelineCursor(1);
        store.setTimelinePlaying(false);
        return;
      }
      store.setTimelineCursor(next);
      animRef.current = requestAnimationFrame(tick);
    };
    animRef.current = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(animRef.current);
  }, [playing]);

  // Keyboard shortcuts (space, arrows)
  useEffect(() => {
    const handler = (e: KeyboardEvent) => {
      // Don't capture if user is typing in an input
      if ((e.target as HTMLElement).tagName === 'INPUT' || (e.target as HTMLElement).tagName === 'TEXTAREA') return;
      if (e.code === 'Space') {
        e.preventDefault();
        const s = useAtlasStore.getState();
        if (s.timelineCursor >= 1 && !s.timelinePlaying) {
          s.setTimelineCursor(0);
          s.setTimelinePlaying(true);
        } else {
          s.setTimelinePlaying(!s.timelinePlaying);
        }
      } else if (e.code === 'ArrowRight') {
        e.preventDefault();
        const s = useAtlasStore.getState();
        s.setTimelineCursor(s.timelineCursor + 0.02);
      } else if (e.code === 'ArrowLeft') {
        e.preventDefault();
        const s = useAtlasStore.getState();
        s.setTimelineCursor(s.timelineCursor - 0.02);
      }
    };
    window.addEventListener('keydown', handler);
    return () => window.removeEventListener('keydown', handler);
  }, []);

  const togglePlay = useCallback(() => {
    const s = useAtlasStore.getState();
    if (s.timelineCursor >= 1 && !s.timelinePlaying) {
      s.setTimelineCursor(0);
      s.setTimelinePlaying(true);
    } else {
      s.setTimelinePlaying(!s.timelinePlaying);
    }
  }, []);

  const cycleSpeed = useCallback(() => {
    const speeds = [0.25, 0.5, 1, 2, 4];
    const idx = speeds.indexOf(speed);
    setSpeed(speeds[(idx + 1) % speeds.length]);
  }, [speed, setSpeed]);

  if (nodeCount < 2) return null;

  return (
    <div style={styles.container}>
      <button style={styles.playBtn} onClick={togglePlay} title="Space to toggle">
        {playing ? '⏸' : '▶'}
      </button>

      <div style={styles.sliderWrap}>
        <input
          type="range"
          min={0}
          max={1}
          step={0.001}
          value={cursor}
          onChange={(e) => setCursor(parseFloat(e.target.value))}
          style={styles.slider}
        />
        {/* Tick marks — evenly spaced in event-time */}
        <div style={styles.tickContainer}>
          {sorted.map((_t, i) => (
            <div
              key={i}
              style={{
                ...styles.tick,
                left: `${((i + 1) / nodeCount) * 100}%`,
                opacity: i < visibleCount ? 1 : 0.25,
              }}
            />
          ))}
        </div>
      </div>

      <span style={styles.count}>{visibleCount}/{nodeCount}</span>

      <button style={styles.speedBtn} onClick={cycleSpeed} title="Playback speed">
        {speed}×
      </button>
    </div>
  );
}

const styles: Record<string, React.CSSProperties> = {
  container: {
    position: 'absolute',
    bottom: 60,
    left: '50%',
    transform: 'translateX(-50%)',
    display: 'flex',
    alignItems: 'center',
    gap: 10,
    padding: '8px 16px',
    background: 'rgba(10, 10, 15, 0.9)',
    borderRadius: 8,
    border: '1px solid rgba(255,255,255,0.1)',
    zIndex: 15,
    backdropFilter: 'blur(8px)',
    minWidth: 420,
  },
  playBtn: {
    width: 32,
    height: 32,
    background: 'rgba(79, 195, 247, 0.15)',
    border: '1px solid rgba(79, 195, 247, 0.3)',
    borderRadius: 6,
    color: '#4fc3f7',
    fontSize: 14,
    cursor: 'pointer',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
  },
  sliderWrap: {
    position: 'relative',
    flex: 1,
    height: 24,
    display: 'flex',
    alignItems: 'center',
  },
  slider: {
    width: '100%',
    height: 4,
    appearance: 'none',
    background: 'rgba(255,255,255,0.1)',
    borderRadius: 2,
    outline: 'none',
    cursor: 'pointer',
    // Webkit thumb
    WebkitAppearance: 'none',
  },
  tickContainer: {
    position: 'absolute',
    top: 18,
    left: 0,
    right: 0,
    height: 6,
    pointerEvents: 'none',
  },
  tick: {
    position: 'absolute',
    width: 2,
    height: 6,
    background: '#4fc3f7',
    borderRadius: 1,
    transform: 'translateX(-1px)',
  },
  count: {
    color: '#888',
    fontSize: 11,
    fontVariantNumeric: 'tabular-nums',
    minWidth: 40,
    textAlign: 'center',
  },
  speedBtn: {
    padding: '4px 8px',
    background: 'none',
    border: '1px solid rgba(255,255,255,0.15)',
    borderRadius: 4,
    color: '#aaa',
    fontSize: 11,
    cursor: 'pointer',
    fontVariantNumeric: 'tabular-nums',
  },
};
