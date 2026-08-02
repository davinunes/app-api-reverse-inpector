import type { RequestId, CapturedRequest, WorkspaceItemId, WorkspaceItem } from '../models';

export type CaptureStatus = 'idle' | 'attaching' | 'capturing' | 'paused' | 'stopping' | 'stopped';

export interface CaptureStoreState {
  readonly status: CaptureStatus;
  readonly requests: Readonly<Record<RequestId, CapturedRequest>>;
  readonly requestIds: readonly RequestId[];
  readonly totalSizeCaptured: number;
}

export interface WorkspaceStoreState {
  readonly items: Readonly<Record<WorkspaceItemId, WorkspaceItem>>;
  readonly itemIds: readonly WorkspaceItemId[];
  readonly isExporting: boolean;
}

export type InspectorTab = 'overview' | 'request' | 'response' | 'schema' | 'export-preview' | 'raw';

export interface InspectorStoreState {
  readonly activeRequestId: RequestId | null;
  readonly activeTab: InspectorTab;
  readonly isInspectorOpen: boolean;
}

export interface SettingsStoreState {
  readonly theme: 'light' | 'dark' | 'system';
  readonly autoGroupRequests: boolean;
  readonly hideAuthorization: boolean;
  readonly hideCookies: boolean;
  readonly ignoredDomains: readonly string[];
}