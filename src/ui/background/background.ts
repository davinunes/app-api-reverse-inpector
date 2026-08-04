import { captureService } from '../../core/services/CaptureService';
import { exportService } from '../../core/services';
import { useCaptureStore } from '../../core/stores/CaptureStore';
import { sanitizerService } from '../../core/sanitizer/SanitizerService';
import { exportMergeResult } from '../../core/exporters/MergeExporter';
import type { CaptureStoreState, SettingsStoreState, WorkspaceStoreState, MergeResult } from '../../core/stores/StoreContracts';

function contentToDataUrl(content: string, mimeType: string): string {
  const bytes = new TextEncoder().encode(content);
  let binary = '';
  const chunkSize = 0x8000;
  for (let i = 0; i < bytes.length; i += chunkSize) {
    binary += String.fromCharCode(...bytes.subarray(i, i + chunkSize));
  }
  return `data:${mimeType};base64,${btoa(binary)}`;
}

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
      capture?: { requests: CaptureStoreState['requests']; requestIds: CaptureStoreState['requestIds'] };
      merge?: MergeResult;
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
          const backgroundCapture = useCaptureStore.getState();
          const captureState: CaptureStoreState = {
            status: backgroundCapture.status,
            requests: message.capture?.requests ?? backgroundCapture.requests,
            requestIds: message.capture?.requestIds ?? backgroundCapture.requestIds,
            totalSizeCaptured: backgroundCapture.totalSizeCaptured
          };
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

          const url = contentToDataUrl(result.content as string, result.mimeType);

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
            }
          );
        } catch (error) {
          sendResponse({ success: false, error: error instanceof Error ? error.message : 'Export failed' });
        }
      })();
      return true;
    }

    if (message.type === 'EXPORT_MERGE' && message.format && message.merge) {
      const merge = message.merge;
      (async () => {
        try {
          const result = exportMergeResult(merge, message.format as 'markdown' | 'json' | 'openapi' | 'curl');
          const url = contentToDataUrl(result.content as string, result.mimeType);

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
