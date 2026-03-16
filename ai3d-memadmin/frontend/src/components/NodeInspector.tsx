/**
 * Right sidebar panel for inspecting and editing selected nodes.
 */
import { useState } from 'react';
import { useAtlasStore } from '../state/store';
import { sendWsMessage } from '../streaming/ws';

const API_BASE = import.meta.env.VITE_API_URL || '';

export function NodeInspector() {
  const selectedNodeId = useAtlasStore((s) => s.selectedNodeId);
  const nodes = useAtlasStore((s) => s.nodes);
  const selectNode = useAtlasStore((s) => s.selectNode);
  const [annotationText, setAnnotationText] = useState('');
  const [newLabel, setNewLabel] = useState('');

  if (!selectedNodeId) return null;
  const node = nodes.get(selectedNodeId);
  if (!node) return null;

  const sendEdit = (action: string, value?: string) => {
    sendWsMessage({ type: 'edit_node', node_id: node.id, action, value: value || '' });
  };

  return (
    <div style={styles.container}>
      <div style={styles.header}>
        <span style={styles.title}>Node Inspector</span>
        <button style={styles.closeBtn} onClick={() => selectNode(null)}>×</button>
      </div>

      <div style={styles.field}>
        <span style={styles.label}>ID</span>
        <span style={styles.value}>{node.id.slice(0, 12)}…</span>
      </div>

      <div style={styles.field}>
        <span style={styles.label}>Modality</span>
        <span style={styles.badge}>{node.modality}</span>
      </div>

      <div style={styles.field}>
        <span style={styles.label}>Label</span>
        <span style={styles.value}>{node.label || '(none)'}</span>
      </div>

      {/* Thumbnail for image nodes */}
      {typeof node.metadata?.thumb_url === 'string' && (
        <div style={styles.field}>
          <img
            src={`${API_BASE}${node.metadata.thumb_url}`}
            alt={node.label}
            style={styles.thumbImg}
          />
        </div>
      )}

      <div style={styles.field}>
        <span style={styles.label}>Position</span>
        <span style={styles.value}>
          [{node.position_3d.map((v) => v.toFixed(3)).join(', ')}]
        </span>
      </div>

      <div style={styles.field}>
        <span style={styles.label}>Pinned</span>
        <span style={styles.value}>{node.pinned ? 'Yes' : 'No'}</span>
      </div>

      {node.annotations.length > 0 && (
        <div style={styles.field}>
          <span style={styles.label}>Annotations</span>
          <div>
            {node.annotations.map((a, i) => (
              <div key={i} style={styles.annotation}>• {a}</div>
            ))}
          </div>
        </div>
      )}

      {/* Actions */}
      <div style={styles.actions}>
        <div style={styles.actionRow}>
          <input
            style={styles.input}
            placeholder="New label"
            value={newLabel}
            onChange={(e) => setNewLabel(e.target.value)}
          />
          <button style={styles.btn} onClick={() => { sendEdit('relabel', newLabel); setNewLabel(''); }}>
            Relabel
          </button>
        </div>

        <div style={styles.actionRow}>
          <input
            style={styles.input}
            placeholder="Annotation"
            value={annotationText}
            onChange={(e) => setAnnotationText(e.target.value)}
          />
          <button style={styles.btn} onClick={() => { sendEdit('annotate', annotationText); setAnnotationText(''); }}>
            Annotate
          </button>
        </div>

        <div style={styles.btnRow}>
          <button style={styles.btn} onClick={() => sendEdit(node.pinned ? 'unpin' : 'pin')}>
            {node.pinned ? 'Unpin' : 'Pin'}
          </button>
          <button style={styles.btn} onClick={() => sendEdit('hide')}>Hide</button>
          <button style={{ ...styles.btn, borderColor: '#f44336', color: '#f44336' }}
            onClick={() => sendEdit('delete')}>
            Delete
          </button>
        </div>
      </div>
    </div>
  );
}

const styles: Record<string, React.CSSProperties> = {
  container: {
    position: 'absolute',
    top: 16,
    right: 16,
    width: 280,
    padding: 16,
    background: 'rgba(10, 10, 15, 0.9)',
    borderRadius: 8,
    border: '1px solid rgba(255,255,255,0.08)',
    fontSize: 12,
    zIndex: 10,
    backdropFilter: 'blur(8px)',
  },
  header: {
    display: 'flex',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 12,
  },
  title: { fontSize: 13, fontWeight: 700, color: '#4fc3f7' },
  closeBtn: {
    background: 'none',
    border: 'none',
    color: '#888',
    fontSize: 18,
    cursor: 'pointer',
  },
  field: { marginBottom: 8, lineHeight: '18px' },
  label: { color: '#888', marginRight: 6 },
  value: { color: '#ddd' },
  badge: {
    padding: '2px 8px',
    borderRadius: 4,
    background: 'rgba(79, 195, 247, 0.15)',
    color: '#4fc3f7',
    fontSize: 11,
  },
  annotation: { color: '#aaa', fontSize: 11, marginTop: 2 },
  thumbImg: {
    width: '100%',
    maxHeight: 120,
    objectFit: 'cover' as const,
    borderRadius: 4,
    border: '1px solid rgba(255,255,255,0.1)',
  },
  actions: { marginTop: 12, borderTop: '1px solid rgba(255,255,255,0.08)', paddingTop: 12 },
  actionRow: { display: 'flex', gap: 6, marginBottom: 8 },
  btnRow: { display: 'flex', gap: 6 },
  input: {
    flex: 1,
    padding: '4px 8px',
    background: 'rgba(255,255,255,0.05)',
    border: '1px solid rgba(255,255,255,0.1)',
    borderRadius: 4,
    color: '#ddd',
    fontSize: 11,
    outline: 'none',
  },
  btn: {
    padding: '4px 10px',
    background: 'none',
    border: '1px solid rgba(255,255,255,0.15)',
    borderRadius: 4,
    color: '#ccc',
    fontSize: 11,
    cursor: 'pointer',
    whiteSpace: 'nowrap',
  },
};
