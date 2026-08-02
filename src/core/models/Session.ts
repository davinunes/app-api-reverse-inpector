import type { RequestId, WorkspaceItemId, Timestamp } from './types';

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
}

export interface SessionSummary {
  readonly id: string;
  readonly name: string;
  readonly createdAt: Timestamp;
  readonly totalRequests: number;
  readonly totalSize: number;
  readonly duration: number;
}