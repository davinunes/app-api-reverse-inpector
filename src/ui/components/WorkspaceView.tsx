import React, { useState, useCallback } from 'react';
import type { WorkspaceItem, WorkspaceItemId } from '../../core/models';
import { getMethodColor } from '../../core/utils/format';

interface WorkspaceViewProps {
  items: WorkspaceItem[];
  onRemoveItem: (itemId: WorkspaceItemId) => void;
  onRenameItem: (itemId: WorkspaceItemId, newTitle: string) => void;
  onReorder: (sourceIndex: number, destinationIndex: number) => void;
  onMerge: () => void;
  getRequestData: (requestId: string) => { method: string; url: string; status?: number } | undefined;
  style?: React.CSSProperties;
}

export const WorkspaceView: React.FC<WorkspaceViewProps> = ({
  items,
  onRemoveItem,
  onRenameItem,
  onReorder,
  onMerge,
  getRequestData
}) => {
  const [editingId, setEditingId] = useState<WorkspaceItemId | null>(null);
  const [editTitle, setEditTitle] = useState('');
  const [draggedItem, setDraggedItem] = useState<WorkspaceItem | null>(null);

  const handleDragStart = useCallback((e: React.DragEvent, item: WorkspaceItem) => {
    setDraggedItem(item);
    e.dataTransfer.effectAllowed = 'move';
    e.dataTransfer.setData('application/x-workspace-item', item.id);
  }, []);

  const handleDragOver = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    e.dataTransfer.dropEffect = 'move';
  }, []);

  const handleDrop = useCallback(
    (e: React.DragEvent, targetItem: WorkspaceItem) => {
      e.preventDefault();
      const sourceId = e.dataTransfer.getData('application/x-workspace-item');
      const sourceIndex = items.findIndex((i) => i.id === sourceId);
      const targetIndex = items.findIndex((i) => i.id === targetItem.id);
      if (sourceIndex !== -1 && targetIndex !== -1 && sourceIndex !== targetIndex) {
        onReorder(sourceIndex, targetIndex);
      }
      setDraggedItem(null);
    },
    [items, onReorder]
  );

  const handleDoubleClick = (item: WorkspaceItem) => {
    setEditingId(item.id);
    setEditTitle(item.title);
  };

  const handleEditBlur = (itemId: WorkspaceItemId) => {
    if (editTitle.trim() && editTitle !== getRequestData(items.find(i => i.id === itemId)?.requestId || '')?.url) {
      onRenameItem(itemId, editTitle.trim());
    }
    setEditingId(null);
    setEditTitle('');
  };

  const handleEditKeyDown = (e: React.KeyboardEvent, itemId: WorkspaceItemId) => {
    if (e.key === 'Enter') {
      handleEditBlur(itemId);
    } else if (e.key === 'Escape') {
      setEditingId(null);
      setEditTitle('');
    }
  };

  if (items.length === 0) {
    return (
      <div style={styles.emptyState}>
        <div style={styles.emptyIcon}>📋</div>
        <p style={styles.emptyText}>Workspace vazio</p>
        <p style={styles.emptyHint}>Arraste requisições da lista ou clique em ➕ para documentar</p>
      </div>
    );
  }

  return (
    <div style={styles.container}>
      <div style={styles.header}>
        <h3 style={styles.title}>Workspace ({items.length})</h3>
        <button style={styles.mergeButton} onClick={onMerge} title="Mesclar schemas de todas as requisições">
          ⚡ Merge
        </button>
      </div>
      <div style={styles.list}>
        {items.map((item, _index) => {
          const request = getRequestData(item.requestId);
          const isDragging = draggedItem?.id === item.id;
          const isEditing = editingId === item.id;

          return (
            <div
              key={item.id}
              style={{
                ...styles.item,
                opacity: isDragging ? 0.5 : 1,
                backgroundColor: isDragging ? '#e8f0fe' : undefined
              }}
              draggable
              onDragStart={(e) => handleDragStart(e, item)}
              onDragOver={handleDragOver}
              onDrop={(e) => handleDrop(e, item)}
              onDragEnd={() => setDraggedItem(null)}
            >
              <div style={styles.dragHandle} title="Arraste para reordenar">
                ☰
              </div>
              <div style={styles.itemContent} onDoubleClick={() => handleDoubleClick(item)}>
                {isEditing ? (
                  <input
                    type="text"
                    value={editTitle}
                    onChange={(e) => setEditTitle(e.target.value)}
                    onBlur={() => handleEditBlur(item.id)}
                    onKeyDown={(e) => handleEditKeyDown(e, item.id)}
                    autoFocus
                    style={styles.editInput}
                  />
                ) : (
                  <>
                    <div style={styles.itemTitle}>{item.title}</div>
                    {request && (
                      <div style={styles.itemMeta}>
                        <span
                          style={{
                            ...styles.methodBadge,
                            backgroundColor: getMethodColor(request.method)
                          }}
                        >
                          {request.method}
                        </span>
                        <span style={styles.itemUrl}>{request.url}</span>
                        {request.status && (
                          <span
                            style={{
                              ...styles.statusBadge,
                              backgroundColor: getStatusColor(request.status)
                            }}
                          >
                            {request.status}
                          </span>
                        )}
                      </div>
                    )}
                  </>
                )}
              </div>
              <button
                style={styles.removeButton}
                onClick={(e) => {
                  e.stopPropagation();
                  onRemoveItem(item.id);
                }}
                title="Remover do Workspace"
              >
                ✕
              </button>
            </div>
          );
        })}
      </div>
    </div>
  );
};
 
function getStatusColor(status: number): string {
  if (status >= 200 && status < 300) return '#e6f4ea';
  if (status >= 300 && status < 400) return '#fff3e0';
  if (status >= 400 && status < 500) return '#fce8e6';
  return '#fce8e6';
}

const styles: Record<string, React.CSSProperties> = {
  container: {
    flex: 1,
    display: 'flex',
    flexDirection: 'column',
    backgroundColor: '#fafafa',
    borderLeft: '1px solid #e0e0e0',
    minWidth: 320,
    maxWidth: 450
  },
  header: {
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: '8px',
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
  mergeButton: {
    padding: '5px 10px',
    backgroundColor: '#1a73e8',
    border: 'none',
    borderRadius: '4px',
    color: 'white',
    fontSize: '12px',
    fontWeight: 500,
    cursor: 'pointer',
    whiteSpace: 'nowrap'
  },
  list: {
    flex: 1,
    overflow: 'auto',
    padding: '8px'
  },
  item: {
    display: 'flex',
    alignItems: 'center',
    gap: '10px',
    padding: '10px 12px',
    backgroundColor: 'white',
    border: '1px solid #e0e0e0',
    borderRadius: '6px',
    marginBottom: '8px',
    cursor: 'grab',
    transition: 'box-shadow 0.1s, background-color 0.1s',
    boxShadow: '0 1px 2px rgba(0,0,0,0.05)'
  },
  dragHandle: {
    color: '#80868b',
    cursor: 'grab',
    padding: '4px',
    fontSize: '16px',
    userSelect: 'none'
  },
  itemContent: {
    flex: 1,
    minWidth: 0,
    cursor: 'pointer'
  },
  itemTitle: {
    fontSize: '13px',
    fontWeight: 500,
    color: '#333',
    whiteSpace: 'nowrap',
    overflow: 'hidden',
    textOverflow: 'ellipsis',
    marginBottom: '4px'
  },
  editInput: {
    width: '100%',
    padding: '6px 8px',
    border: '1px solid #1a73e8',
    borderRadius: '4px',
    fontSize: '13px',
    outline: 'none'
  },
  itemMeta: {
    display: 'flex',
    alignItems: 'center',
    gap: '8px',
    flexWrap: 'wrap'
  },
  itemUrl: {
    fontSize: '11px',
    color: '#80868b',
    fontFamily: 'monospace',
    whiteSpace: 'nowrap',
    overflow: 'hidden',
    textOverflow: 'ellipsis',
    maxWidth: 200
  },
  methodBadge: {
    display: 'inline-block',
    padding: '1px 6px',
    borderRadius: '3px',
    color: 'white',
    fontSize: '10px',
    fontWeight: 600,
    textTransform: 'uppercase'
  },
  statusBadge: {
    display: 'inline-block',
    padding: '1px 6px',
    borderRadius: '3px',
    fontSize: '10px',
    fontWeight: 500,
    color: '#333'
  },
  removeButton: {
    padding: '4px 8px',
    backgroundColor: 'transparent',
    border: 'none',
    color: '#80868b',
    cursor: 'pointer',
    fontSize: '14px',
    borderRadius: '4px',
    opacity: 0,
    transition: 'opacity 0.1s, background-color 0.1s'
  },
  emptyState: {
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
    fontSize: '13px',
    color: '#80868b'
  }
};