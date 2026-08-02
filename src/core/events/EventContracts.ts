import type { CapturedRequest, RequestId, WorkspaceItemId, WorkspaceItem } from '../models';
import type { InspectorTab } from '../stores/StoreContracts';

export type AppEvent =
  | { type: 'CaptureStarted' }
  | { type: 'CaptureStopped' }
  | { type: 'CapturePaused' }
  | { type: 'RequestCaptured'; payload: { request: CapturedRequest } }
  | { type: 'RequestCompleted'; payload: { request: CapturedRequest } }
  | { type: 'RequestFailed'; payload: { requestId: RequestId; error: string } }

  | { type: 'WorkspaceItemAdded'; payload: { item: WorkspaceItem } }
  | { type: 'WorkspaceItemRemoved'; payload: { itemId: WorkspaceItemId } }
  | { type: 'WorkspaceItemRenamed'; payload: { itemId: WorkspaceItemId; newTitle: string } }
  | { type: 'WorkspaceReordered'; payload: { newItemIds: readonly WorkspaceItemId[] } }
  | { type: 'WorkspaceCleared' }

  | { type: 'ExportStarted' }
  | { type: 'ExportFinished'; payload: { format: string; byteSize: number } }
  | { type: 'ExportFailed'; payload: { error: string } }

  | { type: 'InspectorOpened'; payload: { requestId: RequestId } }
  | { type: 'InspectorClosed' }
  | { type: 'InspectorTabChanged'; payload: { tab: InspectorTab } }

  | { type: 'SettingsUpdated' };