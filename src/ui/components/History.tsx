import React, { useState, useEffect } from 'react';
import { useSessionStore, getSessionSummaries, isLoadingSessions } from '../../core/stores/SessionStore';
import { SessionService } from '../../core/services/SessionService';
import { formatBytes, formatDuration, formatTimestamp } from '../../core/utils/format';
import type { SessionSummary } from '../../core/models';

interface HistoryProps {
  onLoadSession: (sessionId: string) => void;
  onDeleteSession: (sessionId: string) => void;
  onRenameSession: (sessionId: string, newName: string) => void;
}

export const History: React.FC<HistoryProps> = ({ 
  onLoadSession,
  onDeleteSession,
  onRenameSession
}) => {
  const summaries = useSessionStore(getSessionSummaries);
  const isLoading = useSessionStore(isLoadingSessions);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editName, setEditName] = useState('');

  useEffect(() => {
    SessionService.loadSessions();
  }, []);

  const handleEditClick = (session: SessionSummary) => {
    setEditingId(session.id);
    setEditName(session.name);
  };

  const handleSaveEdit = (sessionId: string) => {
    if (editName.trim()) {
      onRenameSession(sessionId, editName.trim());
    }
    setEditingId(null);
    setEditName('');
  };

  const handleLoadSession = (sessionId: string) => {
    onLoadSession(sessionId);
  };

  const handleKeyDown = (e: React.KeyboardEvent, sessionId: string) => {
    if (e.key === 'Enter') {
      handleSaveEdit(sessionId);
    } else if (e.key === 'Escape') {
      setEditingId(null);
      setEditName('');
    }
  };

  const confirmDelete = (sessionId: string) => {
    if (window.confirm('Tem certeza que deseja excluir esta sessão?')) {
      onDeleteSession(sessionId);
    }
  };

  if (isLoading) {
    return (
      <div style={styles.loading}>
        Carregando histórico...
      </div>
    );
  }

  if (summaries.length === 0) {
    return (
      <div style={styles.empty}>
        <div style={styles.emptyIcon}>📁</div>
        <p style={styles.emptyText}>Nenhuma sessão salva</p>
        <p style={styles.emptyHint}>Capture requisições e salve a sessão para ver aqui</p>
      </div>
    );
  }

  return (
    <div style={styles.container}>
      <div style={styles.header}>
        <h3 style={styles.title}>Histórico de Sessões ({summaries.length})</h3>
      </div>
      <div style={styles.list}>
        {summaries.map((session) => (
          <div key={session.id} style={styles.item}>
            <div style={styles.itemMain}>
              {editingId === session.id ? (
                <input
                  type="text"
                  value={editName}
                  onChange={(e) => setEditName(e.target.value)}
                  onKeyDown={(e) => handleKeyDown(e, session.id)}
                  onBlur={() => handleSaveEdit(session.id)}
                  autoFocus
                  style={styles.editInput}
                />
              ) : (
                <span style={styles.sessionName} onDoubleClick={() => handleEditClick(session)}>
                  {session.name}
                </span>
              )}
              <span style={styles.sessionMeta}>
                {session.totalRequests} req • {formatBytes(session.totalSize)} • {formatDuration(session.duration)}
              </span>
            </div>
            <div style={styles.itemMeta}>
              <span style={styles.timestamp}>{formatTimestamp(session.createdAt)}</span>
              <div style={styles.actions}>
                <button
                  style={styles.actionButton}
                  onClick={() => handleLoadSession(session.id)}
                  title="Carregar sessão"
                >
                  📂
                </button>
                <button
                  style={styles.actionButton}
                  onClick={() => setEditingId(session.id)}
                  title="Renomear"
                >
                  ✏️
                </button>
                <button
                  style={styles.actionButton}
                  onClick={() => confirmDelete(session.id)}
                  title="Excluir"
                >
                  🗑️
                </button>
              </div>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
};

const styles: Record<string, React.CSSProperties> = {
  container: {
    display: 'flex',
    flexDirection: 'column',
    height: '100%',
    backgroundColor: '#fff'
  },
  header: {
    padding: '12px 16px',
    borderBottom: '1px solid #e0e0e0',
    backgroundColor: '#f8f9fa'
  },
  title: {
    margin: 0,
    fontSize: '14px',
    fontWeight: 600,
    color: '#333'
  },
  list: {
    flex: 1,
    overflow: 'auto',
    padding: '8px'
  },
  item: {
    display: 'flex',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: '10px 12px',
    backgroundColor: '#fafafa',
    border: '1px solid #e0e0e0',
    borderRadius: '6px',
    marginBottom: '8px',
    transition: 'box-shadow 0.1s'
  },
  itemMain: {
    display: 'flex',
    flexDirection: 'column',
    gap: '4px',
    flex: 1,
    minWidth: 0
  },
  sessionName: {
    fontSize: '13px',
    fontWeight: 500,
    color: '#333',
    cursor: 'pointer'
  },
  editInput: {
    width: '100%',
    padding: '6px 8px',
    border: '1px solid #1a73e8',
    borderRadius: '4px',
    fontSize: '13px',
    outline: 'none'
  },
  sessionMeta: {
    fontSize: '11px',
    color: '#80868b',
    fontFamily: 'monospace'
  },
  timestamp: {
    fontSize: '11px',
    color: '#80868b',
    whiteSpace: 'nowrap'
  },
  actions: {
    display: 'flex',
    gap: '4px'
  },
  actionButton: {
    padding: '4px 8px',
    backgroundColor: 'transparent',
    border: 'none',
    cursor: 'pointer',
    fontSize: '14px',
    borderRadius: '4px',
    transition: 'background-color 0.1s'
  },
  empty: {
    flex: 1,
    display: 'flex',
    flexDirection: 'column',
    alignItems: 'center',
    justifyContent: 'center',
    color: '#80868b',
    padding: '20px',
    textAlign: 'center'
  },
  emptyIcon: {
    fontSize: '48px',
    marginBottom: '12px',
    opacity: 0.5
  },
  emptyText: {
    margin: '0 0 8px',
    fontSize: '16px',
    fontWeight: 500,
    color: '#5f6368'
  },
  emptyHint: {
    margin: 0,
    fontSize: '13px'
  },
  loading: {
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    height: '100%',
    color: '#80868b'
  }
};

export default History;