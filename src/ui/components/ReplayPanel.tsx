import React, { useState, useCallback, useRef } from 'react';
import { useCaptureStore, getAllRequests } from '../../core/stores/CaptureStore';
import { replayEngine } from '../../core/services/ReplayEngine';
import type { RequestId, HttpMethod, HttpHeaders } from '../../core/models';

interface ReplayPanelProps {
  onClose: () => void;
}

interface ReplayProgress {
  current: number;
  total: number;
  currentRequest?: { id: string; method: string; url: string };
}

interface ReplayRequestData {
  id: RequestId;
  method: HttpMethod;
  url: string;
  headers: HttpHeaders;
  body: string | null;
}

interface ReplayResponseData {
  status: number;
  duration: number;
  statusText: string;
  error?: string;
}

export const ReplayPanel: React.FC<ReplayPanelProps> = ({ onClose }) => {
  const requests = useCaptureStore(getAllRequests);
  const [isReplaying, setIsReplaying] = useState(false);
  const isReplayingRef = useRef(isReplaying);
  isReplayingRef.current = isReplaying;
  const [progress, setProgress] = useState<ReplayProgress>({ current: 0, total: 0 });
  const [results, setResults] = useState<Record<string, ReplayResponseData>>({});
  const [delay, setDelay] = useState(100);
  const [showResults, setShowResults] = useState(false);

  const handleStartReplay = useCallback(async () => {
    if (isReplayingRef.current || requests.length === 0) return;
    
    setIsReplaying(true);
    setProgress({ current: 0, total: requests.length });
    setResults({});
    
    const requestData: ReplayRequestData[] = requests.map(req => ({
      id: req.id,
      method: req.method,
      url: req.url,
      headers: req.request.headers,
      body: req.request.body ?? null
    }));

    const options = {
      delayBetweenRequests: delay,
      followRedirects: true,
      timeout: 30000,
      onProgress: (current: number, total: number, request: ReplayRequestData) => {
        setProgress({ current, total, currentRequest: { id: request.id, method: request.method, url: request.url } });
      },
      onRequestComplete: (request: ReplayRequestData, response: { status: number; duration: number; statusText: string }) => {
        setResults(prev => ({
          ...prev,
          [request.id]: {
            status: response.status,
            duration: response.duration,
            statusText: response.statusText
          }
        }));
      },
      onError: (request: ReplayRequestData, error: Error) => {
        setResults(prev => ({
          ...prev,
          [request.id]: {
            status: 0,
            error: error.message,
            duration: 0,
            statusText: 'Error'
          }
        }));
      }
    };

    try {
      await replayEngine.replayRequests(requestData, options);
    } finally {
      setIsReplaying(false);
      setShowResults(true);
    }
  }, [requests, delay]);

  const handleStopReplay = useCallback(() => {
    replayEngine.stop();
    setIsReplaying(false);
  }, []);

  const getStatusColor = (status: number): string => {
    if (status === 0) return '#ea4335';
    if (status >= 200 && status < 300) return '#34a853';
    if (status >= 300 && status < 400) return '#fbbc04';
    if (status >= 400 && status < 500) return '#ea4335';
    if (status >= 500) return '#ea4335';
    return '#80868b';
  };

  return (
    <div style={styles.container}>
      <div style={styles.header}>
        <div style={styles.titleSection}>
          <h3 style={styles.title}>Replay Engine</h3>
        </div>
        <button style={styles.closeButton} onClick={onClose} title="Fechar">
          ✕
        </button>
      </div>

      <div style={styles.content}>
        <div style={styles.configSection}>
          <h4 style={styles.sectionTitle}>Configuração</h4>
          <div style={styles.configRow}>
            <label style={styles.label}>
              Delay entre requisições (ms)
              <input
                type="number"
                value={delay}
                onChange={(e) => setDelay(Number(e.target.value))}
                min={0}
                max={5000}
                step={50}
                style={styles.input}
              />
            </label>
            <label style={styles.label}>
              Total de requisições: {requests.length}
            </label>
          </div>
        </div>

        <div style={styles.actionRow}>
          {isReplaying ? (
            <button 
              style={{ ...styles.primaryButton, ...styles.stopButton }}
              onClick={handleStopReplay}
              disabled={!isReplaying}
            >
              ⏹ Parar Replay
            </button>
          ) : (
            <button 
              style={styles.primaryButton}
              onClick={handleStartReplay}
              disabled={isReplaying || requests.length === 0}
            >
              ▶ Iniciar Replay
            </button>
          )}
          
          <button 
            style={styles.secondaryButton}
            onClick={() => setShowResults(!showResults)}
          >
            {showResults ? 'Ocultar' : 'Mostrar'} Resultados
          </button>
        </div>

        {isReplaying && (
          <div style={styles.progressContainer}>
            <div style={styles.progressLabel}>
              Requisição {progress.current} de {progress.total}
            </div>
            <div style={styles.progressBar}>
              <div 
                style={{
                  ...styles.progressFill,
                  width: `${progress.total > 0 ? (progress.current / progress.total) * 100 : 0}%`
                }}
              />
            </div>
            {progress.currentRequest && (
              <div style={styles.currentRequest}>
                {progress.currentRequest.method} {progress.currentRequest.url}
              </div>
            )}
          </div>
        )}

        {showResults && Object.keys(results).length > 0 && (
          <div style={styles.resultsSection}>
            <h4 style={styles.sectionTitle}>Resultados ({Object.keys(results).length})</h4>
            <div style={styles.resultsTable}>
              <div style={styles.tableHeader}>
                <div style={styles.colMethod}>Método</div>
                <div style={styles.colUrl}>URL</div>
                <div style={styles.colStatus}>Status</div>
                <div style={styles.colDuration}>Duração</div>
              </div>
              {requests.map(req => {
                const result = results[req.id];
                
                const statusCell = result ? (
                  <>
                    <span style={{ 
                      ...styles.statusBadge, 
                      backgroundColor: `${getStatusColor(result.status)}20`,
                      color: getStatusColor(result.status),
                      border: `1px solid ${getStatusColor(result.status)}40`
                    }}>
                      {result.status || (result.error ? 'Erro' : 'N/A')}
                    </span>
                    {result.error && (
                      <span style={styles.error} title={result.error}>
                        ⚠
                      </span>
                    )}
                  </>
                ) : (
                  <span style={styles.pending}>Pendente</span>
                );

                return (
                  <div key={req.id} style={styles.tableRow}>
                    <div style={{ 
                      ...styles.colMethod, 
                      backgroundColor: getMethodColor(req.method),
                      color: 'white'
                    }}>
                      {req.method}
                    </div>
                    <div style={styles.colUrl} title={req.url}>
                      {req.url}
                    </div>
                    <div style={styles.colStatus}>
                      {statusCell}
                    </div>
                    <div style={styles.colDuration}>
                      {result ? formatDuration(result.duration) : '-'}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

function formatDuration(ms: number): string {
  if (ms < 1000) return `${ms.toFixed(0)}ms`;
  return `${(ms / 1000).toFixed(2)}s`;
}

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
    display: 'flex',
    flexDirection: 'column',
    height: '100%',
    backgroundColor: '#fff',
    borderLeft: '1px solid #e0e0e0',
    minWidth: 400,
    maxWidth: 600
  },
  header: {
    display: 'flex',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: '12px 16px',
    borderBottom: '1px solid #e0e0e0',
    backgroundColor: '#f8f9fa'
  },
  titleSection: {
    display: 'flex',
    alignItems: 'center',
    gap: '8px'
  },
  title: {
    margin: 0,
    fontSize: '14px',
    fontWeight: 600,
    color: '#333'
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
  content: {
    flex: 1,
    overflow: 'auto',
    padding: '16px',
    display: 'flex',
    flexDirection: 'column',
    gap: '16px'
  },
  configSection: {
    padding: '16px',
    backgroundColor: '#f8f9fa',
    borderRadius: '8px',
    border: '1px solid #e0e0e0'
  },
  sectionTitle: {
    margin: '0 0 12px',
    fontSize: '13px',
    fontWeight: 600,
    color: '#333'
  },
  configRow: {
    display: 'flex',
    gap: '16px',
    alignItems: 'center',
    flexWrap: 'wrap'
  },
  label: {
    display: 'flex',
    flexDirection: 'column',
    gap: '4px',
    fontSize: '12px',
    color: '#5f6368',
    fontWeight: 500
  },
  input: {
    padding: '6px 10px',
    border: '1px solid #dadce0',
    borderRadius: '4px',
    fontSize: '13px',
    width: '100px'
  },
  actionRow: {
    display: 'flex',
    gap: '12px',
    flexWrap: 'wrap'
  },
  primaryButton: {
    padding: '10px 20px',
    backgroundColor: '#1a73e8',
    color: 'white',
    border: 'none',
    borderRadius: '4px',
    fontSize: '13px',
    fontWeight: 500,
    cursor: 'pointer',
    transition: 'background-color 0.1s'
  },
  stopButton: {
    backgroundColor: '#ea4335'
  },
  secondaryButton: {
    padding: '10px 20px',
    backgroundColor: '#f1f3f4',
    color: '#333',
    border: '1px solid #dadce0',
    borderRadius: '4px',
    fontSize: '13px',
    fontWeight: 500,
    cursor: 'pointer'
  },
  progressContainer: {
    padding: '16px',
    backgroundColor: '#e8f0fe',
    borderRadius: '8px',
    border: '1px solid #d2e3fc'
  },
  progressLabel: {
    fontSize: '13px',
    fontWeight: 500,
    color: '#1a73e8',
    marginBottom: '8px'
  },
  progressBar: {
    height: '6px',
    backgroundColor: '#d2e3fc',
    borderRadius: '3px',
    overflow: 'hidden'
  },
  progressFill: {
    height: '100%',
    backgroundColor: '#1a73e8',
    borderRadius: '3px',
    transition: 'width 0.1s'
  },
  currentRequest: {
    marginTop: '8px',
    fontSize: '12px',
    color: '#5f6368',
    fontFamily: 'monospace',
    whiteSpace: 'nowrap',
    overflow: 'hidden',
    textOverflow: 'ellipsis'
  },
  resultsSection: {
    flex: 1,
    overflow: 'auto',
    minHeight: 0
  },
  resultsTable: {
    border: '1px solid #e0e0e0',
    borderRadius: '6px',
    overflow: 'hidden',
    backgroundColor: '#fff'
  },
  tableHeader: {
    display: 'flex',
    backgroundColor: '#f8f9fa',
    borderBottom: '1px solid #e0e0e0',
    fontWeight: 600,
    fontSize: '12px',
    color: '#5f6368'
  },
  tableRow: {
    display: 'flex',
    borderBottom: '1px solid #f0f0f0',
    fontSize: '12px',
    alignItems: 'center'
  },
  colMethod: {
    width: '70px',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    padding: '8px',
    borderRadius: '3px',
    fontSize: '11px',
    fontWeight: 600,
    textTransform: 'uppercase'
  },
  colUrl: {
    flex: 1,
    padding: '8px 12px',
    fontFamily: 'monospace',
    fontSize: '11px',
    whiteSpace: 'nowrap',
    overflow: 'hidden',
    textOverflow: 'ellipsis'
  },
  colStatus: {
    width: '100px',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    gap: '4px',
    padding: '8px'
  },
  colDuration: {
    width: '80px',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    padding: '8px',
    fontFamily: 'monospace',
    fontSize: '11px',
    color: '#5f6368'
  },
  statusBadge: {
    padding: '2px 8px',
    borderRadius: '3px',
    fontSize: '11px',
    fontWeight: 500
  },
  pending: {
    color: '#80868b',
    fontSize: '11px'
  },
  error: {
    cursor: 'help',
    fontSize: '14px'
  }
};

export default ReplayPanel;