import React from 'react';
import type { CapturedRequest } from '../../../core/models';

interface RawTabProps {
  request: CapturedRequest | null;
}

export const RawTab: React.FC<RawTabProps> = ({ request }) => {
  if (!request) {
    return (
      <div style={styles.empty}>
        <p>Selecione uma requisição para ver os dados brutos</p>
      </div>
    );
  }

  const formatJson = (obj: unknown): string => {
    try {
      return JSON.stringify(obj, null, 2);
    } catch {
      return String(obj);
    }
  };

  return (
    <div style={styles.container}>
      <div style={styles.section}>
        <h4 style={styles.sectionTitle}>Request</h4>
        <pre style={styles.pre}>
          {formatJson({
            id: request.id,
            method: request.method,
            url: request.url,
            status: request.status,
            request: request.request,
            response: request.response,
            timing: request.timing,
            error: request.error
          })}
        </pre>
      </div>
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
  section: {
    marginBottom: '16px',
    backgroundColor: '#f8f9fa',
    borderRadius: '8px',
    border: '1px solid #e0e0e0',
    overflow: 'hidden'
  },
  sectionTitle: {
    padding: '12px 16px',
    fontSize: '14px',
    fontWeight: 600,
    color: '#333',
    borderBottom: '1px solid #e0e0e0',
    margin: 0
  },
  pre: {
    margin: 0,
    padding: '16px',
    fontSize: '13px',
    lineHeight: '1.5',
    fontFamily: '"Monaco", "Menlo", "Ubuntu Mono", monospace',
    whiteSpace: 'pre-wrap',
    wordBreak: 'break-word',
    maxHeight: '700px',
    overflow: 'auto',
    backgroundColor: '#1e1e1e',
    color: '#d4d4d4'
  }
};