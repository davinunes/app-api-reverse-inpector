import type { CapturedRequest, RequestId, HttpMethod, HttpHeaders, Timestamp } from '../models';
import type { IDebuggerClient, NetworkRequestWillBeSentEvent, NetworkResponseReceivedEvent, NetworkLoadingFinishedEvent, NetworkLoadingFailedEvent, DebuggerEvent } from '../infrastructure/chrome/DebuggerClient';
import { createDebuggerClient } from '../infrastructure/chrome/DebuggerClient';
import { useCaptureStore } from '../stores/CaptureStore';
import type { CaptureStatus } from '../stores/StoreContracts';
import type { ICaptureService } from './ServiceContracts';

interface PendingRequest {
  requestId: RequestId;
  method: HttpMethod;
  url: string;
  headers: HttpHeaders;
  postData?: string;
  mimeType?: string;
  startTime: Timestamp;
}

/**
 * Orchestrates HTTP capture for a target tab via the Chrome Debugger protocol.
 *
 * Responsibilities:
 * - Attach/detach the debugger client to a tab and enable network events.
 * - Accumulate request/response pairs and publish them to the CaptureStore.
 * - Support pausing, stopping and clearing a capture session.
 */
export class CaptureService implements ICaptureService {
  private client: IDebuggerClient | null = null;
  private targetTabId: number | null = null;
  private pendingRequests: Map<RequestId, PendingRequest> = new Map();
  private responses: Map<RequestId, NetworkResponseReceivedEvent> = new Map();
  private unsubscribeEvents: (() => void) | null = null;

  async startCapture(tabId: number): Promise<void> {
    if (this.client && this.targetTabId === tabId) {
      return;
    }

    await this.stopCapture();

    this.targetTabId = tabId;
    this.client = createDebuggerClient();

    try {
      await this.client.attach({ tabId });
      useCaptureStore.getState().setStatus('capturing');

      this.unsubscribeEvents = this.client.onEvent(this.handleDebuggerEvent.bind(this));
    } catch (error) {
      useCaptureStore.getState().setStatus('stopped');
      throw new Error(`Failed to start capture: ${error instanceof Error ? error.message : String(error)}`);
    }
  }

  async stopCapture(): Promise<void> {
    if (this.client && this.targetTabId !== null) {
      try {
        await this.client.detach({ tabId: this.targetTabId });
      } catch (error) {
        console.warn('[CaptureService] Error detaching debugger:', error);
      }
    }

    if (this.unsubscribeEvents) {
      this.unsubscribeEvents();
      this.unsubscribeEvents = null;
    }

    this.client = null;
    this.targetTabId = null;
    this.pendingRequests.clear();
    this.responses.clear();

    useCaptureStore.getState().setStatus('stopped');
  }

  async pauseCapture(): Promise<void> {
    if (this.targetTabId !== null && this.client) {
      await this.client.sendCommand({ tabId: this.targetTabId }, 'Network.disable');
      useCaptureStore.getState().setStatus('paused');
    }
  }

  clearSession(): void {
    this.pendingRequests.clear();
    this.responses.clear();
    useCaptureStore.getState().clearSession();
  }

  getStatus(): CaptureStatus {
    return useCaptureStore.getState().status;
  }

  getTargetTabId(): number | null {
    return this.targetTabId;
  }

  private handleDebuggerEvent(event: DebuggerEvent): void {
    switch (event.type) {
      case 'Network.requestWillBeSent':
        this.handleRequestWillBeSent(event.params);
        break;
      case 'Network.responseReceived':
        this.handleResponseReceived(event.params);
        break;
      case 'Network.loadingFinished':
        this.handleLoadingFinished(event.params);
        break;
      case 'Network.loadingFailed':
        this.handleLoadingFailed(event.params);
        break;
    }
  }

  private handleRequestWillBeSent(params: NetworkRequestWillBeSentEvent): void {
    const pending: PendingRequest = {
      requestId: params.requestId,
      method: params.request.method as HttpMethod,
      url: params.request.url,
      headers: params.request.headers,
      postData: params.request.postData,
      mimeType: params.request.mimeType,
      startTime: Math.round(params.timestamp * 1000)
    };

    this.pendingRequests.set(params.requestId, pending);

    const request: CapturedRequest = {
      id: params.requestId,
      method: pending.method,
      url: pending.url,
      status: 'pending',
      request: {
        headers: pending.headers,
        body: pending.postData ?? null,
        mimeType: pending.mimeType,
        size: pending.postData ? new TextEncoder().encode(pending.postData).length : 0
      },
      timing: {
        startTime: pending.startTime
      }
    };

    useCaptureStore.getState().addRequest(request);
  }

  private handleResponseReceived(params: NetworkResponseReceivedEvent): void {
    this.responses.set(params.requestId, params);
  }

  private handleLoadingFinished(params: NetworkLoadingFinishedEvent): void {
    const pending = this.pendingRequests.get(params.requestId);
    const response = this.responses.get(params.requestId);

    if (!pending) {
      return;
    }

    const endTime = Math.round(params.timestamp * 1000);
    const duration = endTime - pending.startTime;

    const responseBody: string | null = null;
    let responseSize = 0;

    if (response) {
      responseSize = response.response.encodedDataLength;
    }

    const completedRequest: CapturedRequest = {
      ...useCaptureStore.getState().requests[params.requestId],
      id: params.requestId,
      method: pending.method,
      url: pending.url,
      status: 'completed',
      request: {
        headers: pending.headers,
        body: pending.postData ?? null,
        mimeType: pending.mimeType,
        size: pending.postData ? new TextEncoder().encode(pending.postData).length : 0
      },
      response: response
        ? {
            status: response.response.status,
            statusText: response.response.statusText,
            headers: response.response.headers,
            body: responseBody,
            mimeType: response.response.mimeType,
            size: responseSize
          }
        : undefined,
      timing: {
        startTime: pending.startTime,
        endTime,
        duration
      }
    } as CapturedRequest;

    this.pendingRequests.delete(params.requestId);
    this.responses.delete(params.requestId);

    useCaptureStore.getState().updateRequest(completedRequest);
  }

  private handleLoadingFailed(params: NetworkLoadingFailedEvent): void {
    const pending = this.pendingRequests.get(params.requestId);

    if (!pending) {
      return;
    }

    const endTime = Math.round(params.timestamp * 1000);
    const duration = endTime - pending.startTime;

    const failedRequest: CapturedRequest = {
      ...useCaptureStore.getState().requests[params.requestId],
      id: params.requestId,
      method: pending.method,
      url: pending.url,
      status: 'failed',
      request: {
        headers: pending.headers,
        body: pending.postData ?? null,
        mimeType: pending.mimeType,
        size: pending.postData ? new TextEncoder().encode(pending.postData).length : 0
      },
      timing: {
        startTime: pending.startTime,
        endTime,
        duration
      },
      error: params.errorText
    } as CapturedRequest;

    this.pendingRequests.delete(params.requestId);
    this.responses.delete(params.requestId);

    useCaptureStore.getState().updateRequest(failedRequest);
  }
}
const captureService = new CaptureService();
export { captureService };