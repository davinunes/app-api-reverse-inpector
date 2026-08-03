import type { AppCommand } from '../commands/CommandContracts';
import type { CapturedRequest } from '../models';
import type { SanitizedRequest, SchemaNode } from '../schema/SchemaModels';
import type { WorkspaceStoreState, CaptureStoreState, SettingsStoreState, InspectorTab, CaptureStatus } from '../stores/StoreContracts';

export interface IWorkspaceService {
  execute(
    command: Extract<AppCommand, { type: 'AddRequestToWorkspace' | 'RemoveFromWorkspace' | 'RenameWorkspaceItem' | 'ReorderWorkspace' | 'ClearWorkspace' }>
  ): void;
}

export interface ICaptureService {
  startCapture(tabId: number): Promise<void>;
  stopCapture(): Promise<void>;
  pauseCapture(): Promise<void>;
  clearSession(): void;
  getStatus(): CaptureStatus;
  getTargetTabId(): number | null;
}

export interface ISanitizerService {
  sanitizeRequest(request: CapturedRequest, settings: SettingsStoreState): SanitizedRequest;
  mergeSchemas(schemas: readonly SchemaNode[]): SchemaNode;
}

export interface IExportService {
  export(
    format: 'markdown' | 'json' | 'curl' | 'openapi',
    workspace: WorkspaceStoreState,
    captureStore: CaptureStoreState,
    sanitizer: ISanitizerService,
    settings: SettingsStoreState
  ): Promise<{ content: string | Blob; filename: string; mimeType: string }>;
}

export interface IInspectorService {
  openInspector(requestId: string): void;
  closeInspector(): void;
  changeTab(tab: InspectorTab): void;
}