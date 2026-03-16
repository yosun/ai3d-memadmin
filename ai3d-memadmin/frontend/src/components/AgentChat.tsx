/**
 * Agent chat panel — expandable from compact to full-size overlay.
 */
import { useState, useCallback, useRef, useEffect, type ReactNode } from 'react';
import { useAtlasStore } from '../state/store';

const API_BASE = import.meta.env.VITE_API_URL || '';

const NODE_CITE_RE = /\[\[node:([^\]|]+)\|([^\]]+)\]\]/g;

const UUID_RE = /^[0-9a-f]{8}-?[0-9a-f]{4}-?[0-9a-f]{4}-?[0-9a-f]{4}-?[0-9a-f]{12}$/i;
const HEX_RE = /^[0-9a-f]{16,}$/i;

/** Parse [[node:ID|label]] citations into clickable spans */
function renderWithCitations(text: string): ReactNode {
  const parts: ReactNode[] = [];
  let last = 0;
  for (const match of text.matchAll(NODE_CITE_RE)) {
    if (match.index! > last) parts.push(text.slice(last, match.index!));
    const nodeId = match[1];
    const label = match[2];
    parts.push(
      <span
        key={`${nodeId}-${match.index}`}
        style={styles.nodeCite}
        onClick={() => useAtlasStore.getState().selectNode(nodeId)}
        title={`Select node ${nodeId}`}
      >
        {label}
      </span>,
    );
    last = match.index! + match[0].length;
  }
  if (last < text.length) parts.push(text.slice(last));
  return parts.length ? parts : text;
}

function isMeaninglessName(name: string): boolean {
  const stem = name.replace(/\.[^.]+$/, '');
  return UUID_RE.test(stem) || HEX_RE.test(stem);
}

type PanelSize = 'collapsed' | 'compact' | 'expanded';

interface ChatMessage {
  role: 'user' | 'agent';
  text: string;
  thumbUrl?: string;
}

export function AgentChat() {
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);
  const [size, setSize] = useState<PanelSize>('collapsed');
  const scrollRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const fileRef = useRef<HTMLInputElement>(null);

  // Auto-scroll on new messages
  useEffect(() => {
    scrollRef.current?.scrollTo(0, scrollRef.current.scrollHeight);
  }, [messages]);

  // Autofocus input when panel opens
  useEffect(() => {
    if (size !== 'collapsed') {
      requestAnimationFrame(() => inputRef.current?.focus());
    }
  }, [size]);

  const uploadImage = useCallback(
    async (file: File) => {
      if (loading) return;
      const localUrl = URL.createObjectURL(file);
      const displayName = isMeaninglessName(file.name)
        ? 'uploading image…'
        : file.name;

      setMessages((prev) => [
        ...prev,
        { role: 'user', text: displayName, thumbUrl: localUrl },
      ]);
      setLoading(true);

      try {
        const form = new FormData();
        form.append('file', file);
        // Don't pass label — let the backend caption it if name is meaningless

        const res = await fetch(`${API_BASE}/api/events/upload`, {
          method: 'POST',
          body: form,
        });
        const data = await res.json();
        const serverThumb = data.thumb_url
          ? `${API_BASE}${data.thumb_url}`
          : undefined;
        const label = data.label || file.name;

        // Update the user message with the resolved label + server thumb
        setMessages((prev) => {
          const updated = [...prev];
          let idx = -1;
          for (let j = updated.length - 1; j >= 0; j--) {
            if (updated[j].role === 'user' && updated[j].thumbUrl === localUrl) {
              idx = j;
              break;
            }
          }
          if (idx >= 0) {
            updated[idx] = {
              ...updated[idx],
              text: label,
              thumbUrl: serverThumb || localUrl,
            };
          }
          return updated;
        });

        setMessages((prev) => [
          ...prev,
          { role: 'agent', text: `Ingested image "${label}" into the atlas.` },
        ]);
        // Revoke local blob URL once server thumb is available
        if (serverThumb) URL.revokeObjectURL(localUrl);
      } catch {
        URL.revokeObjectURL(localUrl);
        setMessages((prev) => [
          ...prev,
          { role: 'agent', text: '(upload failed)' },
        ]);
      } finally {
        setLoading(false);
      }
    },
    [loading],
  );

  const onFileChange = useCallback(
    (e: React.ChangeEvent<HTMLInputElement>) => {
      const file = e.target.files?.[0];
      if (file && file.type.startsWith('image/')) uploadImage(file);
      e.target.value = '';
    },
    [uploadImage],
  );

  const send = useCallback(async () => {
    const trimmed = input.trim();
    if (!trimmed || loading) return;

    const userMsg: ChatMessage = { role: 'user', text: trimmed };
    setMessages((prev) => [...prev, userMsg]);
    setInput('');
    setLoading(true);

    try {
      const res = await fetch(`${API_BASE}/api/agent/chat`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ message: trimmed }),
      });
      const data = await res.json();
      setMessages((prev) => [...prev, { role: 'agent', text: data.response || '(no response)' }]);
    } catch (e) {
      setMessages((prev) => [...prev, { role: 'agent', text: '(connection error)' }]);
    } finally {
      setLoading(false);
    }
  }, [input, loading]);

  if (size === 'collapsed') {
    return (
      <button style={styles.toggleBtn} onClick={() => setSize('compact')}>
        💬 Agent
      </button>
    );
  }

  const isExpanded = size === 'expanded';
  const containerStyle: React.CSSProperties = isExpanded
    ? styles.containerExpanded
    : styles.container;

  return (
    <div style={containerStyle}>
      <div style={styles.header}>
        <span style={styles.title}>💬 Agent</span>
        <div style={styles.headerActions}>
          <button
            style={styles.expandBtn}
            onClick={() => setSize(isExpanded ? 'compact' : 'expanded')}
            title={isExpanded ? 'Compact' : 'Expand'}
          >
            {isExpanded ? '⊖' : '⊕'}
          </button>
          <button style={styles.closeBtn} onClick={() => setSize('collapsed')}>×</button>
        </div>
      </div>
      <div ref={scrollRef} style={styles.messages}>
        {messages.length === 0 && (
          <div style={styles.emptyHint}>Ask the agent about the atlas, memories, or trajectories…</div>
        )}
        {messages.map((m, i) => (
          <div key={i} style={m.role === 'user' ? styles.userMsg : styles.agentMsg}>
            {m.thumbUrl && (
              <img
                src={m.thumbUrl}
                alt={m.text}
                style={styles.thumb}
              />
            )}
            <span style={styles.msgText}>
              {m.role === 'agent' ? renderWithCitations(m.text) : m.text}
            </span>
          </div>
        ))}
        {loading && <div style={styles.agentMsg}><span style={styles.typingDots}>●●●</span></div>}
      </div>
      <div style={styles.inputRow}>
        <input
          ref={fileRef}
          type="file"
          accept="image/*"
          style={{ display: 'none' }}
          onChange={onFileChange}
        />
        <button
          style={styles.uploadBtn}
          onClick={() => fileRef.current?.click()}
          title="Upload image"
        >
          📷
        </button>
        <input
          style={styles.input}
          ref={inputRef}
          value={input}
          onChange={(e) => setInput(e.target.value)}
          onKeyDown={(e) => e.key === 'Enter' && send()}
          placeholder="Ask the agent…"
        />
        <button
          style={{
            ...styles.sendBtn,
            opacity: input.trim() ? 1 : 0.4,
          }}
          onClick={send}
          disabled={!input.trim() || loading}
          title="Send"
        >
          ↵
        </button>
      </div>
    </div>
  );
}

const styles: Record<string, React.CSSProperties> = {
  toggleBtn: {
    position: 'absolute',
    bottom: 70,
    right: 16,
    padding: '8px 16px',
    background: 'rgba(10, 10, 15, 0.9)',
    border: '1px solid rgba(79, 195, 247, 0.3)',
    borderRadius: 8,
    color: '#4fc3f7',
    fontSize: 12,
    fontWeight: 600,
    cursor: 'pointer',
    zIndex: 10,
    backdropFilter: 'blur(8px)',
    letterSpacing: 0.3,
    transition: 'border-color 0.2s, background 0.2s',
  },
  container: {
    position: 'absolute',
    bottom: 70,
    right: 16,
    width: 300,
    height: 340,
    display: 'flex',
    flexDirection: 'column',
    background: 'rgba(10, 10, 15, 0.92)',
    borderRadius: 10,
    border: '1px solid rgba(255,255,255,0.1)',
    zIndex: 10,
    backdropFilter: 'blur(10px)',
    overflow: 'hidden',
    transition: 'width 0.25s ease, height 0.25s ease',
    boxShadow: '0 4px 24px rgba(0,0,0,0.4)',
  },
  containerExpanded: {
    position: 'absolute',
    bottom: 70,
    right: 16,
    width: 480,
    height: 520,
    display: 'flex',
    flexDirection: 'column',
    background: 'rgba(10, 10, 15, 0.95)',
    borderRadius: 12,
    border: '1px solid rgba(79, 195, 247, 0.15)',
    zIndex: 20,
    backdropFilter: 'blur(12px)',
    overflow: 'hidden',
    transition: 'width 0.25s ease, height 0.25s ease',
    boxShadow: '0 8px 40px rgba(0,0,0,0.5)',
  },
  header: {
    display: 'flex',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: '10px 14px',
    borderBottom: '1px solid rgba(255,255,255,0.06)',
    background: 'rgba(79, 195, 247, 0.03)',
  },
  headerActions: {
    display: 'flex',
    alignItems: 'center',
    gap: 4,
  },
  title: { fontSize: 12, fontWeight: 700, color: '#4fc3f7', letterSpacing: 0.5 },
  expandBtn: {
    background: 'none',
    border: 'none',
    color: '#4fc3f7',
    fontSize: 16,
    cursor: 'pointer',
    padding: '0 4px',
    opacity: 0.7,
    transition: 'opacity 0.15s',
  },
  closeBtn: {
    background: 'none',
    border: 'none',
    color: '#666',
    fontSize: 18,
    cursor: 'pointer',
    padding: '0 4px',
    transition: 'color 0.15s',
  },
  messages: {
    flex: 1,
    overflowY: 'auto',
    padding: 12,
    display: 'flex',
    flexDirection: 'column',
    gap: 8,
  },
  emptyHint: {
    color: '#555',
    fontSize: 11,
    textAlign: 'center',
    marginTop: 24,
    lineHeight: '1.5',
    fontStyle: 'italic',
  },
  userMsg: {
    alignSelf: 'flex-end',
    padding: '6px 12px',
    background: 'rgba(79, 195, 247, 0.12)',
    borderRadius: '10px 10px 2px 10px',
    fontSize: 12,
    color: '#ddd',
    maxWidth: '85%',
    lineHeight: '1.4',
    wordBreak: 'break-word',
  },
  agentMsg: {
    alignSelf: 'flex-start',
    padding: '6px 12px',
    background: 'rgba(38, 198, 218, 0.08)',
    borderRadius: '10px 10px 10px 2px',
    fontSize: 12,
    color: '#b0b0b0',
    maxWidth: '85%',
    lineHeight: '1.4',
    wordBreak: 'break-word',
  },
  msgText: {
    whiteSpace: 'pre-wrap',
  },
  typingDots: {
    color: '#4fc3f7',
    fontSize: 10,
    letterSpacing: 3,
    animation: 'pulse 1s infinite',
  },
  nodeCite: {
    color: '#4fc3f7',
    textDecoration: 'underline',
    cursor: 'pointer',
    fontWeight: 600,
  },
  inputRow: {
    padding: '8px 10px',
    borderTop: '1px solid rgba(255,255,255,0.06)',
    display: 'flex',
    gap: 6,
    alignItems: 'center',
    background: 'rgba(0,0,0,0.15)',
  },
  uploadBtn: {
    background: 'none',
    border: 'none',
    fontSize: 16,
    cursor: 'pointer',
    padding: '2px 4px',
    flexShrink: 0,
    lineHeight: 1,
    opacity: 0.7,
    transition: 'opacity 0.15s',
  },
  input: {
    flex: 1,
    padding: '8px 12px',
    background: 'rgba(255,255,255,0.05)',
    border: '1px solid rgba(255,255,255,0.1)',
    borderRadius: 6,
    color: '#ddd',
    fontSize: 12,
    outline: 'none',
    minWidth: 0,
    transition: 'border-color 0.15s',
  },
  sendBtn: {
    background: 'rgba(79, 195, 247, 0.15)',
    border: '1px solid rgba(79, 195, 247, 0.3)',
    borderRadius: 6,
    color: '#4fc3f7',
    fontSize: 14,
    fontWeight: 700,
    cursor: 'pointer',
    padding: '6px 10px',
    flexShrink: 0,
    transition: 'opacity 0.15s, background 0.15s',
  },
  thumb: {
    display: 'block',
    maxWidth: 140,
    maxHeight: 100,
    borderRadius: 6,
    marginBottom: 4,
    objectFit: 'cover' as const,
    border: '1px solid rgba(255,255,255,0.06)',
  },
};
