import { captureService } from '../core/services/CaptureService';

chrome.runtime.onMessage.addListener((message, sender, sendResponse) => {
  if (message.type === 'START_CAPTURE' && sender.tab?.id) {
    captureService.startCapture(sender.tab.id)
      .then(() => sendResponse({ success: true }))
      .catch((error) => sendResponse({ success: false, error: error.message }));
    return true;
  }

  if (message.type === 'STOP_CAPTURE') {
    captureService.stopCapture()
      .then(() => sendResponse({ success: true }))
      .catch((error) => sendResponse({ success: false, error: error.message }));
    return true;
  }

  if (message.type === 'PAUSE_CAPTURE') {
    captureService.pauseCapture()
      .then(() => sendResponse({ success: true }))
      .catch((error) => sendResponse({ success: false, error: error.message }));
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
});

chrome.tabs.onRemoved.addListener((tabId) => {
  const state = captureService.getTargetTabId();
  if (state === tabId) {
    captureService.stopCapture();
  }
});

export {};