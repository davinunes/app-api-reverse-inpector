import React, { useState, useEffect, useCallback, useRef } from 'react';
import { useCaptureStoreState, useWorkspaceStoreState, useInspectorStoreState } from '../hooks/useStores';
import { eventDispatcher } from '../../core/events/EventDispatcher';
import type { AppEvent } from '../../core/events/EventContracts';
import { sendCommand } from '../../core/commands/CommandBus';
import { Toolbar } from './Toolbar';
import type { ExportFormat } from './Toolbar';
import { RequestList } from './RequestList';
import { WorkspaceView } from './WorkspaceView';
import { MergeView } from './MergeView';
import { Inspector } from './inspector';
import { Timeline } from './Timeline';
import { History } from './History';
import { ReplayPanel } from './ReplayPanel';
import type { RequestId, WorkspaceItemId } from '../../core/models';

export const DevToolsPanel: React.FC = () => {
  const [filterText, setFilterText] = useState('');
  const [selectedRequestId, setSelectedRequestId] = useState<RequestId | null>(null);
  const [splitRatio, setSplitRatio] = useState(0.65);
  const [inspectorRatio, setInspectorRatio] = useState(0.5);
  const [activeTab, setActiveTab] = useState<'capture' | 'timeline' | 'history' | 'replay'>('capture');
  const splitRef = useRef<HTMLDivElement>(null);
  const inspectorSplitRef = useRef<HTMLDivElement>(null);

  const { requests, status, requestCount } = useCaptureStoreState();
  const { items: workspaceItems } = useWorkspaceStoreState();
  const { isOpen: isInspectorOpen } = useInspectorStoreState();
  const isCapturing = status === 'capturing';

  useEffect(() => {
    const unsubscribe = eventDispatcher.subscribe((event: AppEvent) => {
      if (event.type === 'RequestCaptured' || event.type === 'RequestCompleted') {
        // Auto-select first request if none selected
        if (selectedRequestId === null && requests.length > 0) {
          setSelectedRequestId(requests[0].id);
        }
      }
    });
    return unsubscribe;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [requests.length, selectedRequestId]);

  const handleStartCapture = useCallback(() => {
    sendCommand({ type: 'StartCapture' });
  }, []);

  const handleStopCapture = useCallback(() => {
    sendCommand({ type: 'StopCapture' });
  }, []);

  const handlePauseCapture = useCallback(() => {
    sendCommand({ type: 'PauseCapture' });
  }, []);

  const handleClearSession = useCallback(() => {
    sendCommand({ type: 'ClearSession' });
    setSelectedRequestId(null);
  }, []);

  const handleExport = useCallback((format: ExportFormat) => {
    sendCommand({ type: 'ExportWorkspace', payload: { format } });
  }, []);

  const handleSaveSession = useCallback(() => {
    const name = window.prompt('Nome da sessão:');
    if (name && name.trim()) {
      sendCommand({ type: 'SaveSession', payload: { name: name.trim() } });
    }
  }, []);

  const handleSelectRequest = useCallback((requestId: RequestId) => {
    setSelectedRequestId(requestId);
    sendCommand({ type: 'OpenInspector', payload: { requestId } });
  }, []);

  const handleAddToWorkspace = useCallback((requestId: RequestId) => {
    sendCommand({ type: 'AddRequestToWorkspace', payload: { requestId } });
  }, []);

  const handleRemoveFromWorkspace = useCallback((itemId: WorkspaceItemId) => {
    sendCommand({ type: 'RemoveFromWorkspace', payload: { itemId } });
  }, []);

  const handleRenameWorkspaceItem = useCallback((itemId: WorkspaceItemId, newTitle: string) => {
    sendCommand({ type: 'RenameWorkspaceItem', payload: { itemId, title: newTitle } });
  }, []);

  const handleReorderWorkspace = useCallback((sourceIndex: number, destinationIndex: number) => {
    sendCommand({ type: 'ReorderWorkspace', payload: { sourceIndex, destinationIndex } });
  }, []);

  const handleMergeWorkspace = useCallback(() => {
    sendCommand({ type: 'MergeWorkspace' });
  }, []);

  const getRequestData = useCallback((requestId: string) => {
    const req = requests.find((r: { id: string; method: string; url: string; response?: { status?: number } }) => r.id === requestId);
    if (!req) return undefined;
    return { method: req.method, url: req.url, status: req.response?.status };
  }, [requests]);

  const handleSplitDrag = useCallback((_e: React.MouseEvent) => {
    const handleMouseMove = (moveEvent: MouseEvent) => {
      if (!splitRef.current) return;
      const containerRect = splitRef.current.parentElement!.getBoundingClientRect();
      const newRatio = (moveEvent.clientX - containerRect.left) / containerRect.width;
      setSplitRatio(Math.max(0.3, Math.min(0.85, newRatio)));
    };

    const handleMouseUp = () => {
      document.removeEventListener('mousemove', handleMouseMove);
      document.removeEventListener('mouseup', handleMouseUp);
    };

    document.addEventListener('mousemove', handleMouseMove);
    document.addEventListener('mouseup', handleMouseUp);
  }, []);

  const handleInspectorSplitDrag = useCallback((_e: React.MouseEvent) => {
    const handleMouseMove = (moveEvent: MouseEvent) => {
      if (!inspectorSplitRef.current) return;
      const containerRect = inspectorSplitRef.current.parentElement!.getBoundingClientRect();
      const newRatio = (moveEvent.clientX - containerRect.left) / containerRect.width;
      setInspectorRatio(Math.max(0.3, Math.min(0.7, newRatio)));
    };

    const handleMouseUp = () => {
      document.removeEventListener('mousemove', handleMouseMove);
      document.removeEventListener('mouseup', handleMouseUp);
    };

    document.addEventListener('mousemove', handleMouseMove);
    document.addEventListener('mouseup', handleMouseUp);
  }, []);

  const handleDeleteSession = useCallback((sessionId: string) => {
    sendCommand({ type: 'DeleteSession', payload: { sessionId } });
  }, []);

  const handleRenameSession = useCallback((sessionId: string, newName: string) => {
    sendCommand({ type: 'RenameSession', payload: { sessionId, name: newName } });
  }, []);

  const handleLoadSession = useCallback((sessionId: string) => {
    sendCommand({ type: 'LoadSession', payload: { sessionId } });
  }, []);

  return (
    <div style={styles.container}>
      <Toolbar
        isCapturing={isCapturing}
        onStartCapture={handleStartCapture}
        onStopCapture={handleStopCapture}
        onPauseCapture={handlePauseCapture}
        onClearSession={handleClearSession}
        onExport={handleExport}
        onSaveSession={handleSaveSession}
        requestCount={requestCount}
      />
      <div style={styles.tabBar}>
        <button 
          style={{ ...styles.tab, ...(activeTab === 'capture' ? styles.activeTab : {}) }}
          onClick={() => setActiveTab('capture')}
        >
          📡 Captura
        </button>
        <button 
          style={{ ...styles.tab, ...(activeTab === 'timeline' ? styles.activeTab : {}) }}
          onClick={() => setActiveTab('timeline')}
        >
          📊 Timeline
        </button>
        <button 
          style={{ ...styles.tab, ...(activeTab === 'history' ? styles.activeTab : {}) }}
          onClick={() => setActiveTab('history')}
        >
          📁 Histórico
        </button>
        <button 
          style={{ ...styles.tab, ...(activeTab === 'replay' ? styles.activeTab : {}) }}
          onClick={() => setActiveTab('replay')}
        >
          ▶ Replay
        </button>
      </div>
      <div style={styles.mainArea} ref={splitRef}>
        {activeTab === 'capture' && (
          <>
            <div style={{ ...styles.leftPanel, flex: `${splitRatio}` }}>
              <RequestList
                requests={requests}
                selectedRequestId={selectedRequestId}
                onSelectRequest={handleSelectRequest}
                onAddToWorkspace={handleAddToWorkspace}
                filterText={filterText}
                onFilterChange={setFilterText}
              />
            </div>
            <div
              style={styles.splitter}
              onMouseDown={handleSplitDrag}
              title="Arraste para redimensionar"
            />
            <div style={{ ...styles.rightPanel, flex: `${1 - splitRatio}` }} ref={inspectorSplitRef}>
              {isInspectorOpen ? (
                <>
                  <div style={styles.inspectorArea}>
                    <Inspector onClose={() => sendCommand({ type: 'CloseInspector' })} />
                    <div
                      style={styles.inspectorSplitter}
                      onMouseDown={handleInspectorSplitDrag}
                      title="Arraste para redimensionar"
                    />
                    <WorkspaceView
                      style={{ flex: `${1 - inspectorRatio}` }}
                      items={workspaceItems}
                      onRemoveItem={handleRemoveFromWorkspace}
                      onRenameItem={handleRenameWorkspaceItem}
                      onReorder={handleReorderWorkspace}
                      onMerge={handleMergeWorkspace}
                      getRequestData={getRequestData}
                    />
                  </div>
                </>
              ) : (
                <WorkspaceView
                  items={workspaceItems}
                  onRemoveItem={handleRemoveFromWorkspace}
                  onRenameItem={handleRenameWorkspaceItem}
                  onReorder={handleReorderWorkspace}
                  onMerge={handleMergeWorkspace}
                  getRequestData={getRequestData}
                />
              )}
            </div>
          </>
        )}
        
        {activeTab === 'timeline' && (
          <div style={styles.fullPanel}>
            <Timeline 
              onSelectRequest={handleSelectRequest}
              selectedRequestId={selectedRequestId}
            />
          </div>
        )}
        
        {activeTab === 'history' && (
          <div style={styles.fullPanel}>
            <History 
              onLoadSession={handleLoadSession}
              onDeleteSession={handleDeleteSession}
              onRenameSession={handleRenameSession}
            />
          </div>
        )}
        
        {activeTab === 'replay' && (
          <div style={styles.fullPanel}>
            <ReplayPanel onClose={() => setActiveTab('capture')} />
          </div>
        )}
      </div>
      <MergeView />
    </div>
  );
};

const styles: Record<string, React.CSSProperties> = {
  container: {
    display: 'flex',
    flexDirection: 'column',
    height: '100vh',
    fontFamily: '-apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif',
    backgroundColor: '#fff'
  },
  mainArea: {
    display: 'flex',
    flex: 1,
    overflow: 'hidden',
    minHeight: 0
  },
  leftPanel: {
    display: 'flex',
    flexDirection: 'column',
    minWidth: 400,
    overflow: 'hidden'
  },
  rightPanel: {
    display: 'flex',
    flexDirection: 'column',
    minWidth: 280,
    overflow: 'hidden'
  },
  splitter: {
    width: '4px',
    backgroundColor: '#e0e0e0',
    cursor: 'col-resize',
    transition: 'background-color 0.1s',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center'
  },
  inspectorArea: {
    display: 'flex',
    flexDirection: 'column',
    flex: 1,
    minHeight: 0,
    overflow: 'hidden'
  },
  inspectorSplitter: {
    height: '4px',
    backgroundColor: '#e0e0e0',
    cursor: 'row-resize',
    transition: 'background-color 0.1s',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center'
  },
  tabBar: {
    display: 'flex',
    backgroundColor: '#f8f9fa',
    borderBottom: '1px solid #e0e0e0',
    padding: '0 8px'
  },
  tab: {
    padding: '10px 16px',
    border: 'none',
    backgroundColor: 'transparent',
    fontSize: '13px',
    fontWeight: 500,
    color: '#5f6368',
    cursor: 'pointer',
    borderBottom: '2px solid transparent',
    transition: 'color 0.1s, border-color 0.1s',
    whiteSpace: 'nowrap'
  },
  activeTab: {
    color: '#1a73e8',
    borderBottomColor: '#1a73e8'
  },
  fullPanel: {
    display: 'flex',
    flexDirection: 'column',
    flex: 1,
    minHeight: 0,
    overflow: 'hidden'
  }
};