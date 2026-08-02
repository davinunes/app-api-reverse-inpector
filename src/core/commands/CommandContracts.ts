import type { RequestId, WorkspaceItemId } from '../models';
import type { InspectorTab, SettingsStoreState } from '../stores/StoreContracts';

export type AppCommand =
  | { type: 'StartCapture' }
  | { type: 'StopCapture' }
  | { type: 'PauseCapture' }
  | { type: 'ClearSession' }

  | { type: 'AddRequestToWorkspace'; payload: { requestId: RequestId } }
  | { type: 'RemoveFromWorkspace'; payload: { itemId: WorkspaceItemId } }
  | { type: 'RenameWorkspaceItem'; payload: { itemId: WorkspaceItemId; title: string } }
  | { type: 'ReorderWorkspace'; payload: { sourceIndex: number; destinationIndex: number } }
  | { type: 'ClearWorkspace' }

  | { type: 'OpenInspector'; payload: { requestId: RequestId } }
  | { type: 'CloseInspector' }
  | { type: 'ChangeInspectorTab'; payload: { tab: InspectorTab } }

  | { type: 'ExportWorkspace'; payload: { format: 'markdown' | 'json' | 'curl' | 'openapi' } }

  | { type: 'UpdateSettings'; payload: Partial<SettingsStoreState> };