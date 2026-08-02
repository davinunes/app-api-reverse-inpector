import React from 'react';
import type { OverviewData } from '../../../core/services';
import { formatBytes, formatDuration } from '../../../core/utils/format';

interface OverviewTabProps {
  data: OverviewData | null;
}

export const OverviewTab: React.FC<OverviewTabProps> = ({ data }) => {
  if (!data) {
    return (
      <div style={styles.empty}>
        <p>Selecione uma requisição para ver os detalhes</p>
      </div>
    );
  }

  const statusColor = data.status
    ? data.status >= 200 && data.status < 300
      ? '#34a853'
      : data.status >= 300 && data.status < 400
      ? '#fbbc04'
      : data.status >= 400 && data.status < 500
      ? '#ea4335'
      : '#607d8b'
    : '#80868b';

  return (
    <div style={styles.container}>
      <div style={styles.header}>
        <div style={styles.methodRow}>
          <span
            style={{
              ...styles.methodBadge,
              backgroundColor: getMethodColor(data.method)
            }}
          >
            {data.method}
          </span>
          <span style={styles.url}>{data.url}</span>
        </div>
        {data.status && (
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
        )}
      </div>

      <div style={styles.grid}>
        <div style={styles.card}>
          <div style={styles.cardLabel}>Duração</div>
          <div style={styles.cardValue}>
            {data.duration !== null ? formatDuration(data.duration) : '-'}
          </div>
        </div>
        <div style={styles.card}>
          <div style={styles.cardLabel}>Tipo de Conteúdo</div>
          <div style={styles.cardValue}>{data.mimeType ?? '-'}</div>
        </div>
        <div style={styles.card}>
          <div style={styles.cardLabel}>Tamanho Request</div>
          <div style={styles.cardValue}>{formatBytes(data.requestSize)}</div>
        </div>
        <div style={styles.card}>
          <div style={styles.cardLabel}>Tamanho Response</div>
          <div style={styles.cardValue}>{formatBytes(data.responseSize)}</div>
        </div>
        <div style={styles.card}>
          <div style={styles.cardLabel}>Timestamp</div>
          <div style={styles.cardValue}>{data.timestamp}</div>
        </div>
      </div>

      <div style={styles.section}>
        <h4 style={styles.sectionTitle}>Headers da Requisição</h4>
        <table style={styles.headersTable}>
          <tbody>
            {Object.entries(data.headers ?? {}).map(([key, value]) => (
              <tr key={key} style={styles.headerRow}>
                <td style={styles.headerKey}>{key}</td>
                <td style={styles.headerValue}>{value}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {data.status && (
        <div style={styles.section}>
          <h4 style={styles.sectionTitle}>Headers da Resposta</h4>
          <table style={styles.headersTable}>
            <tbody>
              {Object.entries(data.headers ?? {}).map(([key, value]) => (
                <tr key={key} style={styles.headerRow}>
                  <td style={styles.headerKey}>{key}</td>
                  <td style={styles.headerValue}>{value}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
};

function getMethodColor(method: string): string {
  const colors: Record<string, string> = {
    GET: '#1a73e8',
    POST: '#34a853',
    PUT: '#fbbc04',
    PATCH: '#f9ab00',
    DELETE: '#ea4335',
    OPTIONS: '#673ab7',
    HEAD: '#607d8b'
  };
  return colors[method] || '#607d8b';
}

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
  header: {
    marginBottom: '24px',
    paddingBottom: '16px',
    borderBottom: '1px solid #e0e0e0'
  },
  methodRow: {
    display: 'flex',
    alignItems: 'center',
    gap: '12px',
    marginBottom: '12px'
  },
  methodBadge: {
    display: 'inline-block',
    padding: '4px 12px',
    borderRadius: '4px',
    color: 'white',
    fontSize: '14px',
    fontWeight: 600,
    textTransform: 'uppercase'
  },
  url: {
    fontFamily: 'monospace',
    fontSize: '14px',
    color: '#333',
    wordBreak: 'break-all'
  },
  statusBadge: {
    display: 'inline-block',
    padding: '4px 12px',
    borderRadius: '4px',
    fontSize: '13px',
    fontWeight: 500
  },
  grid: {
    display: 'grid',
    gridTemplateColumns: 'repeat(auto-fill, minmax(200px, 1fr))',
    gap: '16px',
    marginBottom: '24px'
  },
  card: {
    padding: '16px',
    backgroundColor: '#f8f9fa',
    borderRadius: '8px',
    border: '1px solid #e0e0e0'
  },
  cardLabel: {
    fontSize: '12px',
    color: '#80868b',
    textTransform: 'uppercase',
    letterSpacing: '0.5px',
    marginBottom: '4px'
  },
  cardValue: {
    fontSize: '16px',
    fontWeight: 500,
    color: '#333',
    fontFamily: 'monospace'
  },
  section: {
    marginBottom: '24px'
  },
  sectionTitle: {
    fontSize: '14px',
    fontWeight: 600,
    color: '#333',
    marginBottom: '12px',
    paddingBottom: '8px',
    borderBottom: '1px solid #e0e0e0'
  },
  headersTable: {
    width: '100%',
    borderCollapse: 'collapse',
    fontSize: '13px'
  },
  headerRow: {
    borderBottom: '1px solid #f0f0f0'
  },
  headerKey: {
    padding: '8px 12px',
    fontWeight: 500,
    color: '#5f6368',
    width: '30%',
    whiteSpace: 'nowrap'
  },
  headerValue: {
    padding: '8px 12px',
    color: '#333',
    fontFamily: 'monospace',
    wordBreak: 'break-all'
  }
};