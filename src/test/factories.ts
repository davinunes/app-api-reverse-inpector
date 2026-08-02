import type { CapturedRequest, RequestId, HttpMethod, WorkspaceItem, WorkspaceItemId } from '../core/models';
import type { Session, SessionSummary } from '../core/models';
import type { SettingsStoreState } from '../core/stores/StoreContracts';

export const createMockRequest = (overrides: Partial<CapturedRequest> = {}): CapturedRequest => ({
  id: 'req-1' as RequestId,
  method: 'GET' as HttpMethod,
  url: 'https://api.example.com/users',
  status: 'completed',
  request: {
    headers: { 'content-type': 'application/json' },
    body: null,
    mimeType: 'application/json',
    size: 0
  },
  response: {
    status: 200,
    statusText: 'OK',
    headers: { 'content-type': 'application/json' },
    body: '{"id":1,"name":"John"}',
    mimeType: 'application/json',
    size: 25
  },
  timing: {
    startTime: 1000,
    endTime: 1100,
    duration: 100
  },
  ...overrides
});

export const createMockWorkspaceItem = (overrides: Partial<WorkspaceItem> = {}): WorkspaceItem => ({
  id: 'ws-1' as WorkspaceItemId,
  requestId: 'req-1' as RequestId,
  title: 'GET /users',
  order: 0,
  ...overrides
});

export const createMockSession = (overrides: Partial<Session> = {}): Session => ({
  id: 'session-1',
  name: 'Test Session',
  createdAt: 1000,
  updatedAt: 1100,
  requestIds: ['req-1' as RequestId],
  workspaceItemIds: ['ws-1' as WorkspaceItemId],
  totalRequests: 1,
  totalSize: 25,
  duration: 100,
  ...overrides
});

export const createMockSessionSummary = (overrides: Partial<SessionSummary> = {}): SessionSummary => ({
  id: 'session-1',
  name: 'Test Session',
  createdAt: 1000,
  totalRequests: 1,
  totalSize: 25,
  duration: 100,
  ...overrides
});

export const createMockSettings = (overrides: Partial<SettingsStoreState> = {}): SettingsStoreState => ({
  theme: 'dark',
  autoGroupRequests: false,
  hideAuthorization: true,
  hideCookies: true,
  ignoredDomains: [],
  ...overrides
});
