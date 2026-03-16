/**
 * Bottom-left input bar for injecting semantic events + semantic search.
 * Supports text input, drag-and-drop / click-to-upload, and a search mode toggle.
 */
import { useState, useCallback, useRef } from 'react';
import { useAtlasStore } from '../state/store';

const API_BASE = import.meta.env.VITE_API_URL || '';

interface SearchResult {
  id: string;
  label: string;
  cluster_id: number;
  similarity: number;
}

interface UploadPreview {
  localUrl: string;
  label: string;
  serverThumbUrl?: string;
}

export function EventInput() {
  const [text, setText] = useState('');
  const [loading, setLoading] = useState(false);
  const [dragOver, setDragOver] = useState(false);
  const [mode, setMode] = useState<'inject' | 'search'>('inject');
  const [searchResults, setSearchResults] = useState<SearchResult[]>([]);
  const [uploadPreview, setUploadPreview] = useState<UploadPreview | null>(null);
  const [error, setError] = useState<string | null>(null);
  const fileRef = useRef<HTMLInputElement>(null);
  const selectNode = useAtlasStore((s) => s.selectNode);

  const submitText = useCallback(async () => {
    const trimmed = text.trim();
    if (!trimmed || loading) return;
    setLoading(true);
    setError(null);
    try {
      const res = await fetch(`${API_BASE}/api/events`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          modality: 'text',
          content_text: trimmed,
          source: 'user',
        }),
      });
      if (!res.ok) throw new Error(`Server error: ${res.status}`);
      setText('');
    } catch (e) {
      console.error('Failed to send event:', e);
      setError('Failed to inject event');
      setTimeout(() => setError(null), 4000);
    } finally {
      setLoading(false);
    }
  }, [text, loading]);

  const submitSearch = useCallback(async () => {
    const trimmed = text.trim();
    if (!trimmed || loading) return;
    setLoading(true);
    setSearchResults([]);
    try {
      const res = await fetch(`${API_BASE}/api/nodes/search?query=${encodeURIComponent(trimmed)}&top_k=8`);
      const data = await res.json();
      setSearchResults(data.results || []);
    } catch (e) {
      console.error('Search failed:', e);
    } finally {
      setLoading(false);
    }
  }, [text, loading]);

  const handleSubmit = useCallback(() => {
    if (mode === 'search') submitSearch();
    else submitText();
  }, [mode, submitSearch, submitText]);

  const uploadFile = useCallback(async (file: File) => {
    setLoading(true);
    setError(null);
    // Show instant thumbnail for images
    const isImage = file.type.startsWith('image/');
    if (isImage) {
      setUploadPreview({ localUrl: URL.createObjectURL(file), label: file.name });
    }
    try {
      const form = new FormData();
      form.append('file', file);
      // Don't pass label — let the backend generate a meaningful one if filename is a UUID
      form.append('source', 'user');
      const res = await fetch(`${API_BASE}/api/events/upload`, { method: 'POST', body: form });
      if (!res.ok) throw new Error(`Upload failed: ${res.status}`);
      const data = await res.json();
      if (isImage && data.thumb_url) {
        setUploadPreview((prev) =>
          prev
            ? {
                ...prev,
                label: data.label || file.name,
                serverThumbUrl: `${API_BASE}${data.thumb_url}`,
              }
            : null,
        );
        // Auto-clear preview after a few seconds
        setTimeout(() => {
          setUploadPreview((prev) => {
            if (prev?.localUrl) URL.revokeObjectURL(prev.localUrl);
            return null;
          });
        }, 5000);
      }
    } catch (e) {
      console.error('Upload failed:', e);
      setError('Upload failed');
      setUploadPreview((prev) => {
        if (prev?.localUrl) URL.revokeObjectURL(prev.localUrl);
        return null;
      });
      setTimeout(() => setError(null), 4000);
    } finally {
      setLoading(false);
    }
  }, []);

  const handleDrop = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    setDragOver(false);
    const file = e.dataTransfer.files[0];
    if (file) uploadFile(file);
  }, [uploadFile]);

  const handleFileChange = useCallback((e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) uploadFile(file);
    e.target.value = '';
  }, [uploadFile]);

  return (
    <div style={styles.container}>
      {/* Mode toggle */}
      <div style={styles.modeRow}>
        <button
          style={mode === 'inject' ? styles.modeActive : styles.modeBtn}
          onClick={() => { setMode('inject'); setSearchResults([]); }}
        >
          ↵ Inject
        </button>
        <button
          style={mode === 'search' ? styles.modeActive : styles.modeBtn}
          onClick={() => setMode('search')}
        >
          🔍 Search
        </button>
      </div>

      <div style={styles.row}>
        <input
          style={styles.input}
          placeholder={mode === 'search' ? 'Search semantic memory…' : 'Inject semantic event…'}
          value={text}
          onChange={(e) => setText(e.target.value)}
          onKeyDown={(e) => e.key === 'Enter' && handleSubmit()}
          disabled={loading}
        />
        <button style={styles.btn} onClick={handleSubmit} disabled={loading}>
          {loading ? '…' : mode === 'search' ? '🔍' : '↵'}
        </button>
      </div>

      {/* Search results */}
      {searchResults.length > 0 && (
        <div style={styles.resultList}>
          {searchResults.map((r) => (
            <button
              key={r.id}
              style={styles.resultItem}
              onClick={() => selectNode(r.id)}
            >
              <span style={styles.resultLabel}>{r.label}</span>
              <span style={styles.resultMeta}>
                c{r.cluster_id} · {(r.similarity * 100).toFixed(0)}%
              </span>
            </button>
          ))}
        </div>
      )}

      {/* Upload preview thumbnail */}
      {uploadPreview && (
        <div style={styles.previewRow}>
          <img
            src={uploadPreview.serverThumbUrl || uploadPreview.localUrl}
            alt={uploadPreview.label}
            style={styles.previewThumb}
          />
          <span style={styles.previewLabel}>{uploadPreview.label}</span>
          <button
            style={styles.previewClose}
            onClick={() => {
              if (uploadPreview?.localUrl) URL.revokeObjectURL(uploadPreview.localUrl);
              setUploadPreview(null);
            }}
          >
            ×
          </button>
        </div>
      )}

      {/* Error feedback */}
      {error && (
        <div style={{ color: '#f44336', fontSize: 11, padding: '4px 8px' }}>{error}</div>
      )}

      {/* Drop zone for multimodal uploads */}
      <div
        style={{
          ...styles.dropZone,
          borderColor: dragOver ? '#4fc3f7' : 'rgba(255,255,255,0.1)',
          background: dragOver ? 'rgba(79,195,247,0.08)' : 'rgba(10,10,15,0.6)',
        }}
        onDragOver={(e) => { e.preventDefault(); setDragOver(true); }}
        onDragLeave={() => setDragOver(false)}
        onDrop={handleDrop}
        onClick={() => fileRef.current?.click()}
      >
        <span style={styles.dropLabel}>
          {loading ? 'Uploading…' : '📎 Drop image, doc, or audio'}
        </span>
        <input
          ref={fileRef}
          type="file"
          style={{ display: 'none' }}
          accept="image/*,audio/*,text/*,.pdf,.json,.md,.csv"
          onChange={handleFileChange}
        />
      </div>
    </div>
  );
}

const styles: Record<string, React.CSSProperties> = {
  container: {
    position: 'absolute',
    bottom: 16,
    left: 16,
    display: 'flex',
    flexDirection: 'column',
    gap: 6,
    zIndex: 10,
  },
  modeRow: {
    display: 'flex',
    gap: 2,
  },
  modeBtn: {
    flex: 1,
    padding: '4px 0',
    background: 'rgba(10, 10, 15, 0.7)',
    border: '1px solid rgba(255,255,255,0.08)',
    borderRadius: 4,
    color: '#666',
    fontSize: 10,
    cursor: 'pointer',
  },
  modeActive: {
    flex: 1,
    padding: '4px 0',
    background: 'rgba(79, 195, 247, 0.15)',
    border: '1px solid rgba(79, 195, 247, 0.4)',
    borderRadius: 4,
    color: '#4fc3f7',
    fontSize: 10,
    cursor: 'pointer',
    fontWeight: 700,
  },
  row: {
    display: 'flex',
    gap: 6,
  },
  input: {
    width: 260,
    padding: '8px 12px',
    background: 'rgba(10, 10, 15, 0.85)',
    border: '1px solid rgba(255,255,255,0.1)',
    borderRadius: 6,
    color: '#ddd',
    fontSize: 12,
    outline: 'none',
    backdropFilter: 'blur(8px)',
  },
  btn: {
    padding: '8px 14px',
    background: 'rgba(79, 195, 247, 0.15)',
    border: '1px solid rgba(79, 195, 247, 0.3)',
    borderRadius: 6,
    color: '#4fc3f7',
    fontSize: 14,
    cursor: 'pointer',
  },
  dropZone: {
    width: 300,
    padding: '8px 12px',
    borderRadius: 6,
    border: '1px dashed',
    cursor: 'pointer',
    textAlign: 'center',
    backdropFilter: 'blur(8px)',
    transition: 'border-color 0.2s, background 0.2s',
  },
  dropLabel: {
    color: '#888',
    fontSize: 11,
    letterSpacing: 0.3,
  },
  resultList: {
    maxHeight: 180,
    overflowY: 'auto',
    display: 'flex',
    flexDirection: 'column',
    gap: 2,
    background: 'rgba(10, 10, 15, 0.9)',
    borderRadius: 6,
    padding: 4,
    border: '1px solid rgba(255,255,255,0.08)',
    backdropFilter: 'blur(8px)',
  },
  resultItem: {
    display: 'flex',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: '5px 8px',
    background: 'rgba(79, 195, 247, 0.06)',
    border: '1px solid rgba(79, 195, 247, 0.12)',
    borderRadius: 4,
    cursor: 'pointer',
    textAlign: 'left',
    color: '#ccc',
    fontSize: 11,
    transition: 'background 0.15s',
  },
  resultLabel: {
    flex: 1,
    overflow: 'hidden',
    textOverflow: 'ellipsis',
    whiteSpace: 'nowrap',
    marginRight: 8,
  },
  resultMeta: {
    color: '#4fc3f7',
    fontSize: 10,
    whiteSpace: 'nowrap',
  },
  previewRow: {
    display: 'flex',
    alignItems: 'center',
    gap: 8,
    padding: '6px 10px',
    background: 'rgba(10, 10, 15, 0.85)',
    borderRadius: 6,
    border: '1px solid rgba(79, 195, 247, 0.2)',
  },
  previewThumb: {
    width: 48,
    height: 48,
    borderRadius: 4,
    objectFit: 'cover' as const,
    flexShrink: 0,
  },
  previewLabel: {
    flex: 1,
    color: '#ccc',
    fontSize: 11,
    overflow: 'hidden',
    textOverflow: 'ellipsis',
    whiteSpace: 'nowrap',
  },
  previewClose: {
    background: 'none',
    border: 'none',
    color: '#888',
    fontSize: 14,
    cursor: 'pointer',
    flexShrink: 0,
  },
};
