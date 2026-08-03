import type { RequestId, WorkspaceItemId, Timestamp } from './types';
import type { CapturedRequest } from './CapturedRequest';
import type { WorkspaceItem } from './Workspace';

export interface Session {
  readonly id: string;
  readonly name: string;
  readonly createdAt: Timestamp;
  readonly updatedAt: Timestamp;
  readonly requestIds: readonly RequestId[];
  readonly workspaceItemIds: readonly WorkspaceItemId[];
  readonly totalRequests: number;
  readonly totalSize: number;
  readonly duration: number; // session duration in ms
  readonly requests?: readonly CapturedRequest[];
  readonly workspaceItems?: readonly WorkspaceItem[];
}

export interface SessionSummary {
  readonly id: string;
  readonly name: string;
  readonly createdAt: Timestamp;
  readonly totalRequests: number;
  readonly totalSize: number;
  readonly duration: number;
}