import type { RequestId, HttpMethod, HttpHeaders, NameValuePair, Timestamp } from './types';

export type RequestStatus = 'pending' | 'completed' | 'failed';

export interface RequestPayload {
  readonly headers: HttpHeaders;
  readonly body?: string | null;
  readonly queryParameters?: NameValuePair[];
  readonly mimeType?: string;
  readonly size: number;
}

export interface ResponsePayload {
  readonly status: number;
  readonly statusText: string;
  readonly headers: HttpHeaders;
  readonly body?: string | null;
  readonly mimeType?: string;
  readonly size: number;
}

export interface CapturedRequest {
  readonly id: RequestId;
  readonly method: HttpMethod;
  readonly url: string;
  readonly status: RequestStatus;

  readonly request: RequestPayload;
  readonly response?: ResponsePayload;

  readonly timing: {
    readonly startTime: Timestamp;
    readonly endTime?: Timestamp;
    readonly duration?: number;
  };

  readonly error?: string;
}