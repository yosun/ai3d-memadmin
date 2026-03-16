/**
 * SubtitleBar – bottom-of-screen transcription display for Live API voice.
 */
import { useAtlasStore } from '../state/store';

export function SubtitleBar() {
  const voiceState = useAtlasStore((s) => s.voiceState);
  const inputTranscript = useAtlasStore((s) => s.inputTranscript);
  const outputTranscript = useAtlasStore((s) => s.outputTranscript);

  // Only show when voice is active and there's something to display
  if (voiceState === 'idle' || (!inputTranscript && !outputTranscript)) return null;

  const text = outputTranscript || inputTranscript;
  const isUser = !outputTranscript && !!inputTranscript;

  return (
    <div style={styles.bar}>
      <span style={{ ...styles.prefix, color: isUser ? '#4fc3f7' : '#ab47bc' }}>
        {isUser ? 'You' : 'Atlas'}
      </span>
      <span style={styles.text}>{text}</span>
    </div>
  );
}

const styles: Record<string, React.CSSProperties> = {
  bar: {
    position: 'absolute',
    bottom: 16,
    left: '50%',
    transform: 'translateX(-50%)',
    maxWidth: '70%',
    padding: '8px 18px',
    background: 'rgba(10, 10, 15, 0.85)',
    borderRadius: 8,
    border: '1px solid rgba(255,255,255,0.08)',
    backdropFilter: 'blur(10px)',
    zIndex: 20,
    display: 'flex',
    gap: 8,
    alignItems: 'center',
  },
  prefix: {
    fontSize: 10,
    fontWeight: 700,
    textTransform: 'uppercase',
    letterSpacing: 0.5,
    flexShrink: 0,
  },
  text: {
    fontSize: 13,
    color: '#ddd',
    lineHeight: 1.4,
    overflow: 'hidden',
    display: '-webkit-box',
    WebkitLineClamp: 3,
    WebkitBoxOrient: 'vertical' as const,
    wordBreak: 'break-word' as const,
  },
};
