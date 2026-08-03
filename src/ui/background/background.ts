import { captureService } from '../../core/services/CaptureService';
import { exportService } from '../../core/services';
import { useCaptureStore } from '../../core/stores/CaptureStore';
import { sanitizerService } from '../../core/sanitizer/SanitizerService';
import type { CaptureStoreState, SettingsStoreState, WorkspaceStoreState } from '../../core/stores/StoreContracts';

function getCaptureSnapshot(): Pick<CaptureStoreState, 'status' | 'requests' | 'requestIds' | 'totalSizeCaptured'> {
  const state = useCaptureStore.getState();
  return {
    status: state.status,
    requests: state.requests,
    requestIds: state.requestIds,
    totalSizeCaptured: state.totalSizeCaptured
  };
}

function broadcastCaptureState(): void {
  chrome.runtime.sendMessage({ type: 'CAPTURE_STATE', state: getCaptureSnapshot() }).catch(() => {
    // No receiver (e.g. popup/panel closed) — ignore.
  });
}

useCaptureStore.subscribe(broadcastCaptureState);

chrome.runtime.onMessage.addListener(
  (
    message: {
      type: string;
      tabId?: number;
      tab?: { id?: number };
      format?: string;
      workspace?: { items: WorkspaceStoreState['items']; itemIds: WorkspaceStoreState['itemIds'] };
    },
    sender: chrome.runtime.MessageSender,
    sendResponse: (response: unknown) => void
  ) => {
    if (message.type === 'START_CAPTURE') {
      const tabId = message.tabId ?? sender.tab?.id;
      if (tabId) {
        captureService
          .startCapture(tabId)
          .then(() => sendResponse({ success: true }))
          .catch((error: Error) => sendResponse({ success: false, error: error.message }));
        return true;
      }
    }

    if (message.type === 'STOP_CAPTURE') {
      captureService
        .stopCapture()
        .then(() => sendResponse({ success: true }))
        .catch((error: Error) => sendResponse({ success: false, error: error.message }));
      return true;
    }

    if (message.type === 'PAUSE_CAPTURE') {
      captureService
        .pauseCapture()
        .then(() => sendResponse({ success: true }))
        .catch((error: Error) => sendResponse({ success: false, error: error.message }));
      return true;
    }

    if (message.type === 'CLEAR_SESSION') {
      captureService.clearSession();
      sendResponse({ success: true });
      return true;
    }

    if (message.type === 'GET_CAPTURE_STATE') {
      sendResponse({ state: getCaptureSnapshot() });
      return true;
    }

    if (message.type === 'EXPORT_WORKSPACE' && message.format) {
      (async () => {
        try {
          const captureState = useCaptureStore.getState();
          const workspaceState: WorkspaceStoreState = {
            items: message.workspace?.items ?? {},
            itemIds: message.workspace?.itemIds ?? [],
            isExporting: false
          };
          const settings: SettingsStoreState = {
            theme: 'system',
            autoGroupRequests: false,
            hideAuthorization: true,
            hideCookies: true,
            ignoredDomains: []
          };

          const result = await exportService.export(
            message.format as 'markdown' | 'json' | 'curl' | 'openapi',
            workspaceState,
            captureState,
            sanitizerService,
            settings
          );

          const blob = new Blob([result.content as string], { type: result.mimeType });
          const url = URL.createObjectURL(blob);

          chrome.downloads.download(
            {
              url,
              filename: result.filename,
              saveAs: true
            },
            (downloadId) => {
              if (downloadId) {
                sendResponse({ success: true, downloadId });
              } else {
                sendResponse({ success: false, error: 'Download failed' });
              }
              URL.revokeObjectURL(url);
            }
          );
        } catch (error) {
          sendResponse({ success: false, error: error instanceof Error ? error.message : 'Export failed' });
        }
      })();
      return true;
    }
  }
);

chrome.tabs.onRemoved.addListener((tabId: number) => {
  const state = captureService.getTargetTabId();
  if (state === tabId) {
    captureService.stopCapture();
  }
});

export {};
