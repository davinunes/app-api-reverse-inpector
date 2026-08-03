export interface DebuggerTarget {
  tabId: number;
}

export interface NetworkRequestWillBeSentEvent {
  requestId: string;
  request: {
    url: string;
    method: string;
    headers: Record<string, string>;
    postData?: string;
    mimeType?: string;
  };
  type?: string;
  resourceType?: string;
  timestamp: number;
  wallTime: number;
  initiator?: {
    type: string;
  };
}

export interface NetworkResponseReceivedEvent {
  requestId: string;
  response: {
    url: string;
    status: number;
    statusText: string;
    headers: Record<string, string>;
    mimeType: string;
    fromDiskCache: boolean;
    fromServiceWorker: boolean;
    encodedDataLength: number;
  };
  timestamp: number;
}

export interface NetworkLoadingFinishedEvent {
  requestId: string;
  timestamp: number;
  encodedDataLength: number;
}

export interface NetworkLoadingFailedEvent {
  requestId: string;
  timestamp: number;
  errorText: string;
  canceled: boolean;
}

export type DebuggerEvent =
  | { type: 'Network.requestWillBeSent'; params: NetworkRequestWillBeSentEvent }
  | { type: 'Network.responseReceived'; params: NetworkResponseReceivedEvent }
  | { type: 'Network.loadingFinished'; params: NetworkLoadingFinishedEvent }
  | { type: 'Network.loadingFailed'; params: NetworkLoadingFailedEvent };

export interface IDebuggerClient {
  attach(target: DebuggerTarget): Promise<void>;
  detach(target: DebuggerTarget): Promise<void>;
  sendCommand(target: DebuggerTarget, method: string, params?: Record<string, unknown>): Promise<unknown>;
  onEvent(listener: (event: DebuggerEvent) => void): () => void;
}

export function createDebuggerClient(): IDebuggerClient {
  const listeners: Array<(event: DebuggerEvent) => void> = [];
  let currentTargetTabId: number | null = null;

  return {
    async attach(target: DebuggerTarget) {
      currentTargetTabId = target.tabId;
      await chrome.debugger.attach({ tabId: target.tabId }, '1.3');
      await chrome.debugger.sendCommand({ tabId: target.tabId }, 'Network.enable');
    },

    async detach(target: DebuggerTarget) {
      await chrome.debugger.detach({ tabId: target.tabId });
      if (currentTargetTabId === target.tabId) {
        currentTargetTabId = null;
      }
    },

    async sendCommand(target: DebuggerTarget, method: string, params?: Record<string, unknown>) {
      return chrome.debugger.sendCommand({ tabId: target.tabId }, method, params);
    },

    onEvent(listener: (event: DebuggerEvent) => void) {
      listeners.push(listener);

      const handler = (source: chrome.debugger.Debuggee, method: string, params: unknown) => {
        if (currentTargetTabId !== null && source.tabId === currentTargetTabId) {
          const event = mapDebuggerEvent(method, params);
          if (event) {
            for (const l of listeners) {
              try {
                l(event);
              } catch (error) {
                console.error('[DebuggerClient] Error in listener:', error);
              }
            }
          }
        }
      };

      chrome.debugger.onEvent.addListener(handler);

      return () => {
        const index = listeners.indexOf(listener);
        if (index !== -1) {
          listeners.splice(index, 1);
        }
        chrome.debugger.onEvent.removeListener(handler);
      };
    }
  };
}

function mapDebuggerEvent(method: string, params: unknown): DebuggerEvent | null {
  switch (method) {
    case 'Network.requestWillBeSent':
      return { type: 'Network.requestWillBeSent', params: params as NetworkRequestWillBeSentEvent };
    case 'Network.responseReceived':
      return { type: 'Network.responseReceived', params: params as NetworkResponseReceivedEvent };
    case 'Network.loadingFinished':
      return { type: 'Network.loadingFinished', params: params as NetworkLoadingFinishedEvent };
    case 'Network.loadingFailed':
      return { type: 'Network.loadingFailed', params: params as NetworkLoadingFailedEvent };
    default:
      return null;
  }
}