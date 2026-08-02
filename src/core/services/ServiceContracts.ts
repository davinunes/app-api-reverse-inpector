import type { AppCommand } from '../commands/CommandContracts';
import type { CapturedRequest, SanitizedRequest, Workspace, WorkspaceStoreState, CaptureStoreState, SettingsStoreState } from '../models';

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
}

export interface ISanitizerService {
  sanitizeRequest(request: CapturedRequest, settings: SettingsStoreState): SanitizedRequest;
  mergeSchemas(schemas: readonly SanitizedRequest[]): SanitizedRequest;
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
  changeTab(tab: import('../stores/StoreContracts').InspectorTab): void;
}