import React, { useState, useEffect, useCallback, useRef } from 'react';
import { useCaptureStoreState, useWorkspaceStoreState, useInspectorStoreState } from '../hooks/useStores';
import { eventDispatcher } from '../../core/events/EventDispatcher';
import type { AppEvent } from '../../core/events/EventContracts';
import { sendCommand } from '../../core/commands/CommandBus';
import { Toolbar } from './Toolbar';
import { RequestList } from './RequestList';
import { WorkspaceView } from './WorkspaceView';
import { Inspector } from './inspector';
import type { RequestId, WorkspaceItemId } from '../../core/models';

export const DevToolsPanel: React.FC = () => {
  const [filterText, setFilterText] = useState('');
  const [selectedRequestId, setSelectedRequestId] = useState<RequestId | null>(null);
  const [splitRatio, setSplitRatio] = useState(0.65);
  const [inspectorRatio, setInspectorRatio] = useState(0.5);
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
    // In a real extension, this would get the current tab ID
    // For now, we'll use a placeholder - the background script handles actual tab attachment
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

  return (
    <div style={styles.container}>
      <Toolbar
        isCapturing={isCapturing}
        onStartCapture={handleStartCapture}
        onStopCapture={handleStopCapture}
        onPauseCapture={handlePauseCapture}
        onClearSession={handleClearSession}
        requestCount={requestCount}
      />
      <div style={styles.mainArea} ref={splitRef}>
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
                getRequestData={getRequestData}
              />
            </div>
          ) : (
            <WorkspaceView
              items={workspaceItems}
              onRemoveItem={handleRemoveFromWorkspace}
              onRenameItem={handleRenameWorkspaceItem}
              onReorder={handleReorderWorkspace}
              getRequestData={getRequestData}
            />
          )}
        </div>
      </div>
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
  }
};