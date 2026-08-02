import React, { useState, useCallback } from 'react';
import type { ResponseViewData } from '../../../core/services';

interface ResponseTabProps {
  data: ResponseViewData | null;
  expandedSections: Record<string, boolean>;
  onToggleSection: (section: string, expanded: boolean) => void;
}

export const ResponseTab: React.FC<ResponseTabProps> = ({
  data,
  expandedSections,
  onToggleSection
}) => {
  const [bodyViewMode, setBodyViewMode] = useState<'formatted' | 'raw'>('formatted');

  const renderSection = useCallback((
    title: string,
    sectionKey: string,
    children: React.ReactNode,
    isEmpty: boolean = false
  ) => {
    const expanded = expandedSections[sectionKey] ?? true;
    return (
      <div style={styles.section} key={sectionKey}>
        <button
          style={styles.sectionHeader}
          onClick={() => onToggleSection(sectionKey, !expanded)}
        >
          <span style={{ ...styles.chevron, transform: expanded ? 'rotate(0deg)' : 'rotate(-90deg)' }}>
            ▶
          </span>
          <span style={styles.sectionTitle}>{title}</span>
          {isEmpty && <span style={styles.emptyBadge}>Vazio</span>}
        </button>
        {expanded && (
          <div style={styles.sectionContent}>{children}</div>
        )}
      </div>
    );
  }, [expandedSections, onToggleSection]);

  if (!data) {
    return (
      <div style={styles.empty}>
        <p>Selecione uma requisição para ver os detalhes</p>
      </div>
    );
  }

  if (data.status === 0) {
    return (
      <div style={styles.empty}>
        <p>Sem resposta (requisição falhou ou pendente)</p>
      </div>
    );
  }

  const statusColor = data.status >= 200 && data.status < 300
    ? '#34a853'
    : data.status >= 300 && data.status < 400
    ? '#fbbc04'
    : data.status >= 400 && data.status < 500
    ? '#ea4335'
    : '#607d8b';

  const renderKeyValueTable = (items: Record<string, string>) => (
    <table style={styles.table}>
      <tbody>
        {Object.entries(items).map(([key, value]) => (
          <tr key={key} style={styles.row}>
            <td style={styles.key}>{key}</td>
            <td style={styles.value}>{value}</td>
          </tr>
        ))}
      </tbody>
    </table>
  );

  const renderBody = () => {
    if (!data.body) return <div style={styles.emptyBody}>Sem corpo</div>;

    const content = bodyViewMode === 'formatted' ? data.bodyFormatted : data.body;

    return (
      <div style={styles.bodyContainer}>
        <div style={styles.bodyHeader}>
          <span style={styles.bodyLabel}>Body ({data.mimeType ?? 'unknown'})</span>
          <div style={styles.bodyActions}>
            <button
              style={{
                ...styles.viewModeButton,
                backgroundColor: bodyViewMode === 'formatted' ? '#1a73e8' : '#f1f3f4',
                color: bodyViewMode === 'formatted' ? 'white' : '#333'
              }}
              onClick={() => setBodyViewMode('formatted')}
            >
              Formatado
            </button>
            <button
              style={{
                ...styles.viewModeButton,
                backgroundColor: bodyViewMode === 'raw' ? '#1a73e8' : '#f1f3f4',
                color: bodyViewMode === 'raw' ? 'white' : '#333'
              }}
              onClick={() => setBodyViewMode('raw')}
            >
              Raw
            </button>
          </div>
        </div>
        <pre style={styles.bodyPre}>{content}</pre>
      </div>
    );
  };

  return (
    <div style={styles.container}>
      <div style={styles.statusHeader}>
        <span
          style={{
            ...styles.statusBadge,
            backgroundColor: `${statusColor}20`,
            color: statusColor,
            border: `1px solid ${statusColor}40`
          }}
        >
          {data.status} {data.statusText}
        </span>
        <span style={styles.statusInfo}>
          {data.mimeType && `Content-Type: ${data.mimeType}`}
        </span>
      </div>

      {renderSection(
        'Headers',
        'responseHeaders',
        renderKeyValueTable(data.headers),
        Object.keys(data.headers).length === 0
      )}
      {renderSection('Body', 'responseBody', renderBody(), !data.body)}
    </div>
  );
};

const styles: Record<string, React.CSSProperties> = {
  container: {
    padding: '16px',
    overflow: 'auto',
    height: '100%'
  },
  empty: {
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    height: '100%',
    color: '#80868b'
  },
  statusHeader: {
    display: 'flex',
    alignItems: 'center',
    gap: '16px',
    padding: '16px',
    backgroundColor: '#f8f9fa',
    borderRadius: '8px',
    marginBottom: '16px',
    border: '1px solid #e0e0e0'
  },
  statusBadge: {
    display: 'inline-block',
    padding: '8px 16px',
    borderRadius: '4px',
    fontSize: '14px',
    fontWeight: 600
  },
  statusInfo: {
    fontSize: '13px',
    color: '#80868b',
    fontFamily: 'monospace'
  },
  section: {
    marginBottom: '16px',
    border: '1px solid #e0e0e0',
    borderRadius: '8px',
    backgroundColor: '#fff',
    overflow: 'hidden'
  },
  sectionHeader: {
    display: 'flex',
    alignItems: 'center',
    gap: '8px',
    padding: '12px 16px',
    backgroundColor: '#f8f9fa',
    borderBottom: '1px solid #e0e0e0',
    cursor: 'pointer',
    fontSize: '13px',
    fontWeight: 600,
    color: '#333',
    width: '100%',
    textAlign: 'left',
    border: 'none'
  },
  chevron: {
    fontSize: '10px',
    color: '#80868b',
    transition: 'transform 0.1s',
    display: 'inline-block'
  },
  sectionTitle: {
    flex: 1
  },
  emptyBadge: {
    fontSize: '11px',
    color: '#80868b',
    padding: '2px 6px',
    backgroundColor: '#f1f3f4',
    borderRadius: '10px'
  },
  sectionContent: {
    padding: '16px'
  },
  table: {
    width: '100%',
    borderCollapse: 'collapse',
    fontSize: '13px'
  },
  row: {
    borderBottom: '1px solid #f0f0f0'
  },
  key: {
    padding: '8px 12px',
    fontWeight: 500,
    color: '#5f6368',
    width: '30%',
    whiteSpace: 'nowrap',
    verticalAlign: 'top'
  },
  value: {
    padding: '8px 12px',
    color: '#333',
    fontFamily: 'monospace',
    wordBreak: 'break-all'
  },
  bodyContainer: {
    backgroundColor: '#f8f9fa',
    borderRadius: '6px',
    overflow: 'hidden'
  },
  bodyHeader: {
    display: 'flex',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: '12px 16px',
    backgroundColor: '#fff',
    borderBottom: '1px solid #e0e0e0'
  },
  bodyLabel: {
    fontSize: '13px',
    fontWeight: 500,
    color: '#333'
  },
  bodyActions: {
    display: 'flex',
    gap: '8px'
  },
  viewModeButton: {
    padding: '4px 12px',
    borderRadius: '4px',
    border: 'none',
    fontSize: '12px',
    fontWeight: 500,
    cursor: 'pointer',
    transition: 'background-color 0.1s'
  },
  bodyPre: {
    margin: 0,
    padding: '16px',
    fontSize: '13px',
    lineHeight: '1.5',
    fontFamily: '"Monaco", "Menlo", "Ubuntu Mono", monospace',
    whiteSpace: 'pre-wrap',
    wordBreak: 'break-word',
    maxHeight: '500px',
    overflow: 'auto'
  },
  emptyBody: {
    padding: '24px',
    textAlign: 'center',
    color: '#80868b',
    fontStyle: 'italic'
  }
};