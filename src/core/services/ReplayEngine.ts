import type { RequestId, HttpMethod, HttpHeaders } from '../models';

export interface ReplayOptions {
  delayBetweenRequests?: number; // ms
  followRedirects?: boolean;
  timeout?: number;
  onProgress?: (current: number, total: number, request: ReplayRequest) => void;
  onRequestComplete?: (request: ReplayRequest, response: ReplayResponse) => void;
  onError?: (request: ReplayRequest, error: Error) => void;
}

export interface ReplayResponse {
  status: number;
  statusText: string;
  headers: HttpHeaders;
  body: string | null;
  duration: number;
  fromCache: boolean;
}

export interface ReplayRequest {
  id: RequestId;
  method: HttpMethod;
  url: string;
  headers: HttpHeaders;
  body: string | null;
}

/**
 * Replays captured requests against their real endpoints.
 *
 * Responsibilities:
 * - Execute a list of requests sequentially with configurable delay.
 * - Support cancellation via AbortController and per-request timeout.
 * - Report progress, per-request results and errors through callbacks.
 */
export class ReplayEngine {
  private abortController: AbortController | null = null;
  private isRunning = false;

  async replayRequests(
    requests: ReadonlyArray<ReplayRequest>,
    options: ReplayOptions = {}
  ): Promise<ReplayResponse[]> {
    this.abortController = new AbortController();
    this.isRunning = true;
    
    const {
      delayBetweenRequests = 100,
      followRedirects = true,
      timeout = 30000,
      onProgress,
      onRequestComplete,
      onError
    } = options;

    const results: ReplayResponse[] = [];

    for (let i = 0; i < requests.length; i++) {
      if (!this.isRunning || this.abortController.signal.aborted) {
        break;
      }

      const request = requests[i];
      
      if (onProgress) {
        onProgress(i, requests.length, request);
      }

      try {
        const response = await this.executeRequest(request, {
          followRedirects,
          timeout,
          signal: this.abortController.signal
        });

        if (onRequestComplete) {
          onRequestComplete(request, response);
        }

        results.push(response);
      } catch (error) {
        const err = error instanceof Error ? error : new Error(String(error));
        if (onError) {
          onError(request, err);
        }
        
        // Add error result
        results.push({
          status: 0,
          statusText: err.message,
          headers: {},
          body: null,
          duration: 0,
          fromCache: false
        });
      }

      // Delay between requests
      if (i < requests.length - 1 && delayBetweenRequests > 0) {
        await this.sleep(delayBetweenRequests);
      }
    }

    return results;
  }

  private async executeRequest(
    request: { method: string; url: string; headers: Record<string, string>; body: string | null },
    options: { followRedirects: boolean; timeout: number; signal: AbortSignal }
  ): Promise<{
    status: number;
    statusText: string;
    headers: Record<string, string>;
    body: string | null;
    duration: number;
    fromCache: boolean;
  }> {
    const startTime = performance.now();
    
    const fetchOptions: RequestInit = {
      method: request.method,
      headers: request.headers,
      body: request.body || undefined,
      redirect: options.followRedirects ? 'follow' : 'manual',
      signal: options.signal,
      credentials: 'same-origin' as RequestCredentials
    };

    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), options.timeout);
    
    // Combine abort signals
    const combinedSignal = AbortSignal.any ? 
      AbortSignal.any([options.signal, controller.signal]) : 
      options.signal;
    
    if (combinedSignal !== options.signal) {
      fetchOptions.signal = combinedSignal;
    }

    try {
      const response = await fetch(request.url, fetchOptions);
      clearTimeout(timeoutId);
      
      const duration = performance.now() - startTime;
      const responseHeaders: Record<string, string> = {};
      response.headers.forEach((value, key) => {
        responseHeaders[key] = value;
      });

      let body: string | null = null;
      const contentType = response.headers.get('content-type') || '';
      if (contentType.includes('application/json') || 
          contentType.includes('text/') ||
          contentType.includes('application/xml')) {
        body = await response.text();
      }

      return {
        status: response.status,
        statusText: response.statusText,
        headers: responseHeaders,
        body,
        duration,
        fromCache: false // Can't reliably detect from fetch API
      };
    } catch (error) {
      clearTimeout(timeoutId);
      throw error;
    }
  }

  stop(): void {
    this.isRunning = false;
    if (this.abortController) {
      this.abortController.abort();
    }
  }

  getIsRunning(): boolean {
    return this.isRunning;
  }

  private sleep(ms: number): Promise<void> {
    return new Promise(resolve => setTimeout(resolve, ms));
  }
}

export const replayEngine = new ReplayEngine();