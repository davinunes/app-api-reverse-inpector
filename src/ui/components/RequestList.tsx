import React, { useState, useCallback } from 'react';
import type { CapturedRequest, RequestId } from '../../core/models';
import { formatDuration, formatTimestamp, getMethodColor } from '../../core/utils/format';

interface RequestListProps {
  requests: CapturedRequest[];
  selectedRequestId: RequestId | null;
  onSelectRequest: (requestId: RequestId) => void;
  onAddToWorkspace: (requestId: RequestId) => void;
  filterText: string;
  onFilterChange: (text: string) => void;
}

export const RequestList: React.FC<RequestListProps> = ({
  requests,
  selectedRequestId,
  onSelectRequest,
  onAddToWorkspace,
  filterText,
  onFilterChange
}) => {
  const [sortColumn, setSortColumn] = useState<'method' | 'url' | 'status' | 'duration' | 'startTime'>('startTime');
  const [sortDirection, setSortDirection] = useState<'asc' | 'desc'>('desc');

  const handleSort = useCallback((column: 'method' | 'url' | 'status' | 'duration' | 'startTime') => {
    setSortColumn(column);
    setSortDirection((prev) => (prev === 'asc' ? 'desc' : 'asc'));
  }, []);

  const filteredRequests = requests
    .filter((req) => {
      if (!filterText) return true;
      const search = filterText.toLowerCase();
      return (
        req.url.toLowerCase().includes(search) ||
        req.method.toLowerCase().includes(search) ||
        String(req.response?.status ?? '').includes(search)
      );
    })
    .sort((a, b) => {
      let aVal: string | number = 0;
      let bVal: string | number = 0;

      switch (sortColumn) {
        case 'method':
          aVal = a.method;
          bVal = b.method;
          break;
        case 'url':
          aVal = a.url;
          bVal = b.url;
          break;
        case 'status':
          aVal = a.response?.status ?? 0;
          bVal = b.response?.status ?? 0;
          break;
        case 'duration':
          aVal = a.timing.duration ?? 0;
          bVal = b.timing.duration ?? 0;
          break;
        case 'startTime':
          aVal = a.timing.startTime;
          bVal = b.timing.startTime;
          break;
      }

      if (typeof aVal === 'string' && typeof bVal === 'string') {
        return sortDirection === 'asc'
          ? aVal.localeCompare(bVal)
          : bVal.localeCompare(aVal);
      }
      return sortDirection === 'asc'
        ? (aVal as number) - (bVal as number)
        : (bVal as number) - (aVal as number);
    });

  const handleRowClick = (requestId: RequestId) => {
    onSelectRequest(requestId);
  };

  const handleAddClick = (e: React.MouseEvent, requestId: RequestId) => {
    e.stopPropagation();
    onAddToWorkspace(requestId);
  };

  const handleDragStart = (e: React.DragEvent, requestId: RequestId) => {
    e.dataTransfer.setData('application/x-request-id', requestId);
    e.dataTransfer.effectAllowed = 'copy';
  };

  return (
    <div style={styles.container}>
      <div style={styles.filterBar}>
        <input
          type="text"
          placeholder="Filtrar por URL, método, status..."
          value={filterText}
          onChange={(e) => onFilterChange(e.target.value)}
          style={styles.filterInput}
        />
      </div>
      <div style={styles.tableWrapper}>
        <table style={styles.table}>
          <thead>
            <tr style={styles.headerRow}>
              <th style={{ ...styles.headerCell, width: '32px' }} onClick={() => handleSort('method')}>
                Método
              </th>
              <th style={{ ...styles.headerCell, flex: 1 }} onClick={() => handleSort('url')}>
                URL
              </th>
              <th style={{ ...styles.headerCell, width: '80px' }} onClick={() => handleSort('status')}>
                Status
              </th>
              <th style={{ ...styles.headerCell, width: '100px' }} onClick={() => handleSort('duration')}>
                Duração
              </th>
              <th style={{ ...styles.headerCell, width: '120px' }} onClick={() => handleSort('startTime')}>
                Timestamp
              </th>
              <th style={{ ...styles.headerCell, width: '100px' }}>
                Ações
              </th>
            </tr>
          </thead>
          <tbody>
            {filteredRequests.map((request) => (
              <tr
                key={request.id}
                style={{
                  ...styles.row,
                  backgroundColor: selectedRequestId === request.id ? '#e8f0fe' : undefined
                }}
                onClick={() => handleRowClick(request.id)}
                draggable
                onDragStart={(e) => handleDragStart(e, request.id)}
              >
                <td style={styles.cell}>
                  <span
                    style={{
                      ...styles.methodBadge,
                      backgroundColor: getMethodColor(request.method)
                    }}
                  >
                    {request.method}
                  </span>
                </td>
                <td style={{ ...styles.cell, ...styles.urlCell }}>
                  <span style={styles.urlText}>{request.url}</span>
                  {request.response && (
                    <span style={styles.mimeType}>{request.response.mimeType}</span>
                  )}
                </td>
                <td style={styles.cell}>
                  {request.response ? (
                    <span
                      style={{
                        ...styles.statusBadge,
                        backgroundColor: getStatusColor(request.response.status)
                      }}
                    >
                      {request.response.status}
                    </span>
                  ) : (
                    <span style={styles.pendingBadge}>Pendente</span>
                  )}
                </td>
                <td style={styles.cell}>
                  {request.timing.duration !== undefined
                    ? formatDuration(request.timing.duration)
                    : '-'}
                </td>
                <td style={styles.cell}>
                  {formatTimestamp(request.timing.startTime)}
                </td>
                <td style={styles.cell}>
                  <button
                    style={styles.addButton}
                    onClick={(e) => handleAddClick(e, request.id)}
                    title="Adicionar ao Workspace"
                    disabled={request.status === 'pending'}
                  >
                    ➕
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
        {filteredRequests.length === 0 && (
          <div style={styles.emptyState}>
            {requests.length === 0 ? 'Nenhuma requisição capturada' : 'Nenhuma requisição corresponde ao filtro'}
          </div>
        )}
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
    overflow: 'hidden'
  },
  filterBar: {
    padding: '8px 16px',
    borderBottom: '1px solid #e0e0e0',
    backgroundColor: '#fafafa'
  },
  filterInput: {
    width: '100%',
    padding: '8px 12px',
    border: '1px solid #dadce0',
    borderRadius: '4px',
    fontSize: '13px',
    outline: 'none'
  },
  tableWrapper: {
    flex: 1,
    overflow: 'auto'
  },
  table: {
    width: '100%',
    borderCollapse: 'collapse',
    fontSize: '13px'
  },
  headerRow: {
    backgroundColor: '#f8f9fa',
    position: 'sticky',
    top: 0,
    zIndex: 1
  },
  headerCell: {
    padding: '10px 12px',
    textAlign: 'left',
    fontWeight: 600,
    color: '#5f6368',
    borderBottom: '1px solid #e0e0e0',
    cursor: 'pointer',
    userSelect: 'none',
    whiteSpace: 'nowrap'
  },
  row: {
    borderBottom: '1px solid #f0f0f0',
    cursor: 'pointer',
    transition: 'background-color 0.1s'
  },
  cell: {
    padding: '8px 12px',
    verticalAlign: 'middle'
  },
  urlCell: {
    maxWidth: 500,
    overflow: 'hidden'
  },
  urlText: {
    display: 'block',
    whiteSpace: 'nowrap',
    overflow: 'hidden',
    textOverflow: 'ellipsis',
    fontFamily: 'monospace',
    fontSize: '12px'
  },
  mimeType: {
    display: 'block',
    fontSize: '11px',
    color: '#80868b',
    marginTop: '2px'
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
  statusBadge: {
    display: 'inline-block',
    padding: '2px 8px',
    borderRadius: '3px',
    fontSize: '11px',
    fontWeight: 500,
    color: '#333'
  },
  pendingBadge: {
    display: 'inline-block',
    padding: '2px 8px',
    borderRadius: '3px',
    fontSize: '11px',
    color: '#80868b'
  },
  addButton: {
    padding: '4px 10px',
    backgroundColor: '#f1f3f4',
    border: '1px solid #dadce0',
    borderRadius: '4px',
    cursor: 'pointer',
    fontSize: '14px'
  },
  emptyState: {
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    height: '200px',
    color: '#80868b',
    fontSize: '14px'
  }
};