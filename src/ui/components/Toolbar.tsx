import React from 'react';

interface ToolbarProps {
  isCapturing: boolean;
  onStartCapture: () => void;
  onStopCapture: () => void;
  onPauseCapture: () => void;
  onClearSession: () => void;
  requestCount: number;
}

export const Toolbar: React.FC<ToolbarProps> = ({
  isCapturing,
  onStartCapture,
  onStopCapture,
  onPauseCapture,
  onClearSession,
  requestCount
}) => {
  return (
    <div style={styles.toolbar}>
      <div style={styles.leftSection}>
        {!isCapturing ? (
          <button style={styles.startButton} onClick={onStartCapture} disabled={isCapturing}>
            ▶ Iniciar Captura
          </button>
        ) : (
          <>
            <button style={styles.pauseButton} onClick={onPauseCapture}>
              ⏸ Pausar
            </button>
            <button style={styles.stopButton} onClick={onStopCapture}>
              ■ Parar
            </button>
          </>
        )}
        <button style={styles.clearButton} onClick={onClearSession} disabled={requestCount === 0}>
          🗑 Limpar
        </button>
      </div>
      <div style={styles.rightSection}>
        <span style={styles.statusBadge}>
          {isCapturing ? '🔴 Capturando' : '⚪ Parado'}
        </span>
        <span style={styles.countBadge}>{requestCount} requisições</span>
      </div>
    </div>
  );
};

const styles: Record<string, React.CSSProperties> = {
  toolbar: {
    display: 'flex',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: '12px 16px',
    backgroundColor: '#f8f9fa',
    borderBottom: '1px solid #e0e0e0',
    gap: '12px',
    flexWrap: 'wrap'
  },
  leftSection: {
    display: 'flex',
    gap: '8px',
    alignItems: 'center'
  },
  rightSection: {
    display: 'flex',
    gap: '12px',
    alignItems: 'center'
  },
  startButton: {
    padding: '8px 16px',
    backgroundColor: '#1a73e8',
    color: 'white',
    border: 'none',
    borderRadius: '4px',
    cursor: 'pointer',
    fontWeight: 500,
    fontSize: '13px'
  },
  pauseButton: {
    padding: '8px 16px',
    backgroundColor: '#fbbc04',
    color: '#333',
    border: 'none',
    borderRadius: '4px',
    cursor: 'pointer',
    fontWeight: 500,
    fontSize: '13px'
  },
  stopButton: {
    padding: '8px 16px',
    backgroundColor: '#ea4335',
    color: 'white',
    border: 'none',
    borderRadius: '4px',
    cursor: 'pointer',
    fontWeight: 500,
    fontSize: '13px'
  },
  clearButton: {
    padding: '8px 16px',
    backgroundColor: '#f1f3f4',
    color: '#333',
    border: '1px solid #dadce0',
    borderRadius: '4px',
    cursor: 'pointer',
    fontSize: '13px'
  },
  statusBadge: {
    padding: '4px 10px',
    borderRadius: '12px',
    fontSize: '12px',
    fontWeight: 500
  },
  countBadge: {
    padding: '4px 10px',
    backgroundColor: '#e8f0fe',
    color: '#1a73e8',
    borderRadius: '12px',
    fontSize: '12px',
    fontWeight: 500
  }
};