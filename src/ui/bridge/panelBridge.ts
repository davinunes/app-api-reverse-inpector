import { commandBus } from '../../core/commands/CommandBus';
import { useCaptureStore } from '../../core/stores/CaptureStore';
import { useWorkspaceStore } from '../../core/stores/WorkspaceStore';
import { useMergeStore } from '../../core/stores/MergeStore';
import { eventDispatcher } from '../../core/events/EventDispatcher';
import type { CaptureStoreState } from '../../core/stores/StoreContracts';
import type { CapturedRequest } from '../../core/models';

type CaptureSnapshot = Pick<CaptureStoreState, 'status' | 'requests' | 'requestIds' | 'totalSizeCaptured'>;

function hydrateCapture(snapshot: CaptureSnapshot): void {
  const prev = useCaptureStore.getState();

  for (const requestId of snapshot.requestIds) {
    const request: CapturedRequest | undefined = snapshot.requests[requestId];
    if (!request) continue;

    const isNew = !prev.requests[requestId];
    if (isNew) {
      eventDispatcher.dispatch({ type: 'RequestCaptured', payload: { request } });
    } else if (request.status === 'completed' || request.status === 'failed') {
      eventDispatcher.dispatch({ type: 'RequestCompleted', payload: { request } });
    }
  }

  if (prev.status !== snapshot.status) {
    if (snapshot.status === 'capturing') {
      eventDispatcher.dispatch({ type: 'CaptureStarted' });
    } else if (snapshot.status === 'stopped') {
      eventDispatcher.dispatch({ type: 'CaptureStopped' });
    } else if (snapshot.status === 'paused') {
      eventDispatcher.dispatch({ type: 'CapturePaused' });
    }
  }

  useCaptureStore.setState({
    status: snapshot.status,
    requests: snapshot.requests,
    requestIds: snapshot.requestIds,
    totalSizeCaptured: snapshot.totalSizeCaptured
  });
}

function sendToBackground(message: Record<string, unknown>): void {
  chrome.runtime.sendMessage(message).catch(() => {
    // Background may be unavailable — ignore.
  });
}

/**
 * Bridges the DevTools panel context to the background service worker.
 *
 * The background owns the chrome.debugger capture (and the download for exports);
 * the panel is a UI mirror that hydrates its local stores from background snapshots.
 */
export function initPanelBridge(): void {
  commandBus.registerHandler('StartCapture', () => {
    sendToBackground({ type: 'START_CAPTURE', tabId: chrome.devtools.inspectedWindow.tabId });
  });

  commandBus.registerHandler('StopCapture', () => {
    sendToBackground({ type: 'STOP_CAPTURE' });
  });

  commandBus.registerHandler('PauseCapture', () => {
    sendToBackground({ type: 'PAUSE_CAPTURE' });
  });

  commandBus.registerHandler('ClearSession', () => {
    sendToBackground({ type: 'CLEAR_SESSION' });
  });

  commandBus.registerHandler('ExportWorkspace', (cmd) => {
    const workspace = useWorkspaceStore.getState();
    const capture = useCaptureStore.getState();
    sendToBackground({
      type: 'EXPORT_WORKSPACE',
      format: cmd.payload.format,
      workspace: { items: workspace.items, itemIds: workspace.itemIds },
      capture: { requests: capture.requests, requestIds: capture.requestIds }
    });
  });

  commandBus.registerHandler('ExportMerge', (cmd) => {
    const mergeState = useMergeStore.getState();
    if (mergeState.result) {
      sendToBackground({
        type: 'EXPORT_MERGE',
        format: cmd.payload.format,
        merge: mergeState.result
      });
    }
  });

  chrome.runtime.sendMessage({ type: 'GET_CAPTURE_STATE' }, (response: { state?: CaptureSnapshot } | undefined) => {
    if (response?.state) {
      hydrateCapture(response.state);
    }
  });

  chrome.runtime.onMessage.addListener((message: { type?: string; state?: CaptureSnapshot }) => {
    if (message?.type === 'CAPTURE_STATE' && message.state) {
      hydrateCapture(message.state);
    }
  });
}
