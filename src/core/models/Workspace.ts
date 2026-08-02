import type { RequestId, WorkspaceItemId, Timestamp } from './types';

export interface WorkspaceItem {
  readonly id: WorkspaceItemId;
  readonly requestId: RequestId;
  readonly title: string;
  readonly order: number;
  readonly tags?: readonly string[];
  readonly notes?: string;
}

export interface Workspace {
  readonly items: readonly WorkspaceItem[];
  readonly name: string;
  readonly lastUpdatedAt: Timestamp;
}