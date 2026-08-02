import { captureService } from '../../core/services/CaptureService';
import { exportService } from '../../core/services';
import { useCaptureStore } from '../../core/stores/CaptureStore';
import { useWorkspaceStore } from '../../core/stores/WorkspaceStore';
import { sanitizerService } from '../../core/sanitizer/SanitizerService';
import type { SettingsStoreState } from '../../core/stores/StoreContracts';

chrome.runtime.onMessage.addListener((message: { type: string; tab?: { id?: number }; format?: string }, sender: chrome.runtime.MessageSender, sendResponse: (response: unknown) => void) => {
  if (message.type === 'START_CAPTURE' && sender.tab?.id) {
    captureService.startCapture(sender.tab.id)
      .then(() => sendResponse({ success: true }))
      .catch((error: Error) => sendResponse({ success: false, error: error.message }));
    return true;
  }

  if (message.type === 'STOP_CAPTURE') {
    captureService.stopCapture()
      .then(() => sendResponse({ success: true }))
      .catch((error: Error) => sendResponse({ success: false, error: error.message }));
    return true;
  }

  if (message.type === 'PAUSE_CAPTURE') {
    captureService.pauseCapture()
      .then(() => sendResponse({ success: true }))
      .catch((error: Error) => sendResponse({ success: false, error: error.message }));
    return true;
  }

  if (message.type === 'CLEAR_SESSION') {
    captureService.clearSession();
    sendResponse({ success: true });
    return true;
  }

  if (message.type === 'GET_CAPTURE_STATUS') {
    const status = captureService.getStatus();
    sendResponse({ status });
    return true;
  }

  if (message.type === 'EXPORT_WORKSPACE' && message.format) {
    (async () => {
      try {
        const captureState = useCaptureStore.getState();
        const workspaceState = useWorkspaceStore.getState();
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

        // Create blob and download
        const blob = new Blob([result.content as string], { type: result.mimeType });
        const url = URL.createObjectURL(blob);
        
        chrome.downloads.download({
          url,
          filename: result.filename,
          saveAs: true
        }, (downloadId) => {
          if (downloadId) {
            sendResponse({ success: true, downloadId });
          } else {
            sendResponse({ success: false, error: 'Download failed' });
          }
          URL.revokeObjectURL(url);
        });
      } catch (error) {
        sendResponse({ success: false, error: error instanceof Error ? error.message : 'Export failed' });
      }
    })();
    return true;
  }
});

chrome.tabs.onRemoved.addListener((tabId: number) => {
  const state = captureService.getTargetTabId();
  if (state === tabId) {
    captureService.stopCapture();
  }
});

export {};