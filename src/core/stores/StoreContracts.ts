import type { RequestId, CapturedRequest, WorkspaceItemId, WorkspaceItem } from '../models';
import type { Session, SessionSummary } from '../models';
import type { SchemaNode } from '../schema/SchemaModels';

export type { RequestId, WorkspaceItemId, CapturedRequest, WorkspaceItem } from '../models';
export type { Session, SessionSummary } from '../models';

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

export interface SessionStoreState {
  readonly sessions: Readonly<Record<string, Session>>;
  sessionSummaries: SessionSummary[];
  readonly activeSessionId: string | null;
  readonly isLoading: boolean;
}

export type InspectorTab = 'overview' | 'request' | 'response' | 'schema' | 'export-preview' | 'raw';

export interface InspectorStoreState {
  readonly activeRequestId: RequestId | null;
  readonly activeTab: InspectorTab;
  readonly isInspectorOpen: boolean;
  readonly expandedSections: Readonly<Record<string, boolean>>;
  readonly scrollPosition: number;
  readonly localFilter: string;
  readonly viewMode: string;
}

export interface SettingsStoreState {
  readonly theme: 'light' | 'dark' | 'system';
  readonly autoGroupRequests: boolean;
  readonly hideAuthorization: boolean;
  readonly hideCookies: boolean;
  readonly ignoredDomains: readonly string[];
}

export interface MergeEndpointGroup {
  readonly method: string;
  readonly path: string;
  readonly url: string;
  readonly itemCount: number;
  readonly requestSchema: SchemaNode | null;
  readonly responseSchema: SchemaNode | null;
  readonly headers: Readonly<Record<string, string>>;
  readonly requestHeaders?: Readonly<Record<string, string>>;
  readonly responseHeaders?: Readonly<Record<string, string>>;
  readonly firstStartTime?: number;
  readonly call_order?: number;
}

export interface MergeResult {
  readonly groups: readonly MergeEndpointGroup[];
  readonly itemCount: number;
  readonly groupCount: number;
}

export interface MergeStoreState {
  readonly isOpen: boolean;
  readonly result: MergeResult | null;
}