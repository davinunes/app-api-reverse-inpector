import React from 'react';
import { useMergeStore, isMergeOpen, getMergeResult } from '../../core/stores';
import { getMethodColor } from '../../core/utils/format';
import { SchemaTab } from './inspector/SchemaTab';

export const MergeView: React.FC = () => {
  const isOpen = useMergeStore(isMergeOpen);
  const result = useMergeStore(getMergeResult);

  if (!isOpen || !result) {
    return null;
  }

  return (
    <div style={styles.overlay} onClick={() => useMergeStore.getState().closeMerge()}>
      <div style={styles.modal} onClick={(e) => e.stopPropagation()}>
        <div style={styles.header}>
          <h3 style={styles.title}>Merge do Workspace</h3>
          <span style={styles.badge}>
            {result.itemCount} requisição(ões) • {result.groupCount} endpoint(s)
          </span>
          <button
            style={styles.closeButton}
            onClick={() => useMergeStore.getState().closeMerge()}
            title="Fechar"
          >
            ✕
          </button>
        </div>
        <div style={styles.body}>
          {result.groups.length === 0 ? (
            <div style={styles.empty}>
              Nenhuma requisição no workspace para mesclar.
            </div>
          ) : (
            result.groups.map((group) => (
              <div key={`${group.method} ${group.path}`} style={styles.group}>
                <div style={styles.groupHeader}>
                  <span
                    style={{
                      ...styles.methodBadge,
                      backgroundColor: getMethodColor(group.method)
                    }}
                  >
                    {group.method}
                  </span>
                  <span style={styles.groupPath}>{group.path}</span>
                  <span style={styles.groupCount}>{group.itemCount}</span>
                </div>
                <SchemaTab requestSchema={group.requestSchema} responseSchema={group.responseSchema} />
              </div>
            ))
          )}
        </div>
      </div>
    </div>
  );
};

const styles: Record<string, React.CSSProperties> = {
  overlay: {
    position: 'fixed',
    inset: 0,
    backgroundColor: 'rgba(0, 0, 0, 0.45)',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    zIndex: 1000,
    padding: '24px'
  },
  modal: {
    display: 'flex',
    flexDirection: 'column',
    backgroundColor: '#fff',
    borderRadius: '8px',
    boxShadow: '0 8px 32px rgba(0,0,0,0.25)',
    width: '860px',
    maxWidth: '100%',
    height: '80vh',
    maxHeight: '100%',
    overflow: 'hidden'
  },
  header: {
    display: 'flex',
    alignItems: 'center',
    gap: '12px',
    padding: '12px 16px',
    borderBottom: '1px solid #e0e0e0',
    backgroundColor: '#f8f9fa'
  },
  title: {
    flex: 1,
    margin: 0,
    fontSize: '14px',
    fontWeight: 600,
    color: '#333'
  },
  badge: {
    fontSize: '11px',
    color: '#5f6368',
    padding: '2px 8px',
    backgroundColor: '#e8f0fe',
    borderRadius: '10px',
    whiteSpace: 'nowrap'
  },
  closeButton: {
    padding: '4px 10px',
    backgroundColor: 'transparent',
    border: 'none',
    color: '#80868b',
    cursor: 'pointer',
    fontSize: '16px',
    borderRadius: '4px'
  },
  body: {
    flex: 1,
    overflow: 'auto',
    minHeight: 0,
    padding: '16px',
    display: 'flex',
    flexDirection: 'column',
    gap: '16px'
  },
  empty: {
    padding: '24px',
    textAlign: 'center',
    color: '#80868b',
    fontStyle: 'italic'
  },
  group: {
    border: '1px solid #e0e0e0',
    borderRadius: '8px',
    overflow: 'hidden'
  },
  groupHeader: {
    display: 'flex',
    alignItems: 'center',
    gap: '8px',
    padding: '10px 14px',
    backgroundColor: '#f8f9fa',
    borderBottom: '1px solid #e0e0e0'
  },
  methodBadge: {
    display: 'inline-block',
    padding: '2px 8px',
    borderRadius: '3px',
    color: 'white',
    fontSize: '11px',
    fontWeight: 600,
    textTransform: 'uppercase'
  },
  groupPath: {
    flex: 1,
    fontSize: '13px',
    fontWeight: 600,
    color: '#333',
    fontFamily: 'monospace',
    whiteSpace: 'nowrap',
    overflow: 'hidden',
    textOverflow: 'ellipsis'
  },
  groupCount: {
    fontSize: '11px',
    color: '#5f6368',
    padding: '2px 8px',
    backgroundColor: '#e8f0fe',
    borderRadius: '10px'
  }
};
