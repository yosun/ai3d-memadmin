/**
 * VoiceMic – floating microphone toggle for Gemini Live API voice interaction.
 */
import { useEffect, useRef } from 'react';
import { useAtlasStore, type VoiceState } from '../state/store';
import { startVoice, stopVoice, injectAlert, isVoiceActive } from '../streaming/voice';

const STATE_COLORS: Record<VoiceState, string> = {
  idle: '#4fc3f7',
  connecting: '#ffb74d',
  listening: '#66bb6a',
  speaking: '#ab47bc',
  error: '#ef5350',
};

const STATE_LABELS: Record<VoiceState, string> = {
  idle: 'Voice',
  connecting: 'Connecting…',
  listening: 'Listening',
  speaking: 'Speaking',
  error: 'Error – tap to retry',
};

export function VoiceMic() {
  const voiceState = useAtlasStore((s) => s.voiceState);
  const pendingAlert = useAtlasStore((s) => s.pendingVoiceAlert);
  const clearAlert = useAtlasStore((s) => s.setPendingVoiceAlert);
  const pulseRef = useRef<HTMLDivElement>(null);

  // Inject proactive alerts into the Live API session
  useEffect(() => {
    if (pendingAlert && isVoiceActive()) {
      injectAlert(pendingAlert);
      clearAlert(null);
    }
  }, [pendingAlert, clearAlert]);

  const handleClick = () => {
    if (voiceState === 'idle' || voiceState === 'error') {
      startVoice();
    } else if (voiceState === 'listening' || voiceState === 'speaking') {
      stopVoice();
    }
  };

  const color = STATE_COLORS[voiceState];
  const isActive = voiceState === 'listening' || voiceState === 'speaking';

  return (
    <div style={styles.wrapper}>
      {/* Pulse ring */}
      {isActive && (
        <div
          ref={pulseRef}
          style={{
            ...styles.pulseRing,
            borderColor: color,
            animation: voiceState === 'listening' ? 'voicePulse 1.5s ease-in-out infinite' : 'none',
          }}
        />
      )}
      <button
        onClick={handleClick}
        style={{
          ...styles.btn,
          borderColor: color,
          boxShadow: isActive ? `0 0 16px ${color}44` : 'none',
        }}
        title={STATE_LABELS[voiceState]}
        disabled={voiceState === 'connecting'}
      >
        <span style={{ fontSize: 20, lineHeight: 1 }}>
          {voiceState === 'idle' || voiceState === 'connecting' ? '🎙' : voiceState === 'error' ? '⚠' : '🎙'}
        </span>
      </button>
      <span style={{ ...styles.label, color }}>{STATE_LABELS[voiceState]}</span>

      {/* CSS animation */}
      <style>{`
        @keyframes voicePulse {
          0% { transform: scale(1); opacity: 0.6; }
          50% { transform: scale(1.35); opacity: 0; }
          100% { transform: scale(1); opacity: 0; }
        }
      `}</style>
    </div>
  );
}

const styles: Record<string, React.CSSProperties> = {
  wrapper: {
    position: 'absolute',
    bottom: 70,
    right: 330,
    display: 'flex',
    flexDirection: 'column',
    alignItems: 'center',
    gap: 4,
    zIndex: 15,
  },
  btn: {
    width: 48,
    height: 48,
    borderRadius: '50%',
    background: 'rgba(10, 10, 15, 0.9)',
    border: '2px solid',
    cursor: 'pointer',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    backdropFilter: 'blur(8px)',
    transition: 'border-color 0.2s, box-shadow 0.2s',
    position: 'relative' as const,
  },
  pulseRing: {
    position: 'absolute' as const,
    width: 48,
    height: 48,
    borderRadius: '50%',
    border: '2px solid',
    pointerEvents: 'none' as const,
  },
  label: {
    fontSize: 10,
    fontWeight: 600,
    letterSpacing: 0.3,
    textTransform: 'uppercase' as const,
  },
};
