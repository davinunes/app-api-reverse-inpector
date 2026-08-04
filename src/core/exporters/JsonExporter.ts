import type { IExporter, ExportResult } from './ExportService';
import type { CapturedRequest, WorkspaceItem } from '../models';
import type { SettingsStoreState, WorkspaceStoreState, CaptureStoreState } from '../stores/StoreContracts';
import { SanitizerService } from '../sanitizer/SanitizerService';
import { getWorkspaceItemsWithRequests, sanitizeHeadersForExport } from './ExportHelpers';

export class JsonExporter implements IExporter {
  readonly formatName = 'json';

  async export(
    workspace: WorkspaceStoreState,
    captureStore: CaptureStoreState,
    sanitizer: SanitizerService,
    settings: SettingsStoreState
  ): Promise<ExportResult> {
    const items = getWorkspaceItemsWithRequests(workspace, captureStore);

    const rankByIndex = this.computeCallOrder(items);

    const exportData = {
      exportedAt: new Date().toISOString(),
      workspaceName: 'AREA Workspace',
      itemCount: items.length,
      items: items.map(({ item, request }) => ({
        id: item.id,
        title: item.title,
        order: item.order,
        call_order: rankByIndex[request.id] ?? null,
        tags: item.tags ?? [],
        notes: item.notes ?? '',
        request: this.sanitizeRequestForExport(request, sanitizer, settings)
      }))
    };

    const content = JSON.stringify(exportData, null, 2);
    return {
      content,
      filename: `area-export-${Date.now()}.json`,
      mimeType: 'application/json'
    };
  }

  private computeCallOrder(items: Array<{ item: WorkspaceItem; request: CapturedRequest }>): Record<string, number> {
    const rank: Record<string, number> = {};
    const sorted = [...items].sort(
      (a, b) => (a.request.timing.startTime ?? 0) - (b.request.timing.startTime ?? 0)
    );
    sorted.forEach((entry, index) => {
      rank[entry.request.id] = index + 1;
    });
    return rank;
  }

  private sanitizeRequestForExport(
    request: CapturedRequest,
    _sanitizer: SanitizerService,
    settings: SettingsStoreState
  ) {
    const sanitized = SanitizerService.sanitizeRequest(request, settings);
    
    return {
      id: request.id,
      method: request.method,
      url: request.url,
      status: request.status,
      request: {
        headers: sanitizeHeadersForExport(request.request.headers, settings),
        body: request.request.body,
        queryParameters: request.request.queryParameters ?? [],
        mimeType: request.request.mimeType,
        size: request.request.size
      },
      response: request.response ? {
        status: request.response.status,
        statusText: request.response.statusText,
        headers: sanitizeHeadersForExport(request.response.headers, settings),
        body: request.response.body,
        mimeType: request.response.mimeType,
        size: request.response.size
      } : null,
      timing: request.timing,
      error: request.error,
      schema: {
        request: sanitized.requestSchema ?? null,
        response: sanitized.responseSchema ?? null
      }
    };
  }
}