import type { WorkspaceStoreState, CaptureStoreState, SettingsStoreState } from '../stores/StoreContracts';
import type { SanitizerService } from '../sanitizer/SanitizerService';
import type { CapturedRequest, WorkspaceItem } from '../models';
import { CurlExporter } from './CurlExporter';
import { JsonExporter } from './JsonExporter';
import { MarkdownExporter } from './MarkdownExporter';
import { OpenApiExporter } from './OpenApiExporter';

export interface ExportResult {
  readonly content: string | Blob;
  readonly filename: string;
  readonly mimeType: string;
}

export interface IExporter {
  readonly formatName: string;
  export(
    workspace: WorkspaceStoreState,
    captureStore: CaptureStoreState,
    sanitizer: SanitizerService,
    settings: SettingsStoreState
  ): Promise<ExportResult>;
}

export class ExportService {
  private exporters: Map<string, IExporter> = new Map();

  registerExporter(exporter: IExporter): void {
    this.exporters.set(exporter.formatName, exporter);
  }

  async export(
    format: 'markdown' | 'json' | 'curl' | 'openapi',
    workspace: WorkspaceStoreState,
    captureStore: CaptureStoreState,
    sanitizer: SanitizerService,
    settings: SettingsStoreState
  ): Promise<ExportResult> {
    const exporter = this.exporters.get(format);
    if (!exporter) {
      throw new Error(`Exporter for format '${format}' not found`);
    }
    return exporter.export(workspace, captureStore, sanitizer, settings);
  }

  getRegisteredFormats(): string[] {
    return Array.from(this.exporters.keys());
  }
}

export const exportService = new ExportService();

// Helper functions for building exports
export function getWorkspaceItemsWithRequests(
  workspace: WorkspaceStoreState,
  captureStore: CaptureStoreState
): Array<{ item: WorkspaceItem; request: CapturedRequest }> {
  return workspace.itemIds
    .map(itemId => {
      const item = workspace.items[itemId];
      const request = captureStore.requests[item.requestId];
      return request ? { item, request } : null;
    })
    .filter((v): v is { item: WorkspaceItem; request: CapturedRequest } => v !== null);
}

export function sanitizeHeadersForExport(
  headers: Record<string, string>,
  settings: SettingsStoreState
): Record<string, string> {
  const sanitized: Record<string, string> = {};
  const sensitivePatterns = [
    /authorization/i,
    /cookie/i,
    /password/i,
    /secret/i,
    /token/i,
    /api[_-]?key/i,
    /access[_-]?token/i,
    /refresh[_-]?token/i,
    /auth[_-]?token/i,
    /bearer/i,
    /x[_-]?csrf[_-]?token/i,
    /x[_-]?xsrf[_-]?token/i
  ];

  for (const [key, value] of Object.entries(headers)) {
    const lowerKey = key.toLowerCase();

    if (settings.hideAuthorization && lowerKey === 'authorization') {
      sanitized[key] = 'Bearer <SANITIZED>';
      continue;
    }

    if (settings.hideCookies && (lowerKey === 'cookie' || lowerKey === 'set-cookie')) {
      sanitized[key] = '<SANITIZED>';
      continue;
    }

    const isSensitive = sensitivePatterns.some(pattern => pattern.test(key));
    if (isSensitive) {
      sanitized[key] = '<SANITIZED>';
      continue;
    }

    sanitized[key] = value;
  }

  return sanitized;
}

export function escapeForShell(value: string): string {
  // Escape single quotes by ending the quote, adding escaped quote, and restarting
  return "'" + value.replace(/'/g, "'\\''") + "'";
}

export function buildQueryString(params: Array<{ name: string; value: string }>): string {
  if (params.length === 0) return '';
  return '?' + params.map(p => `${encodeURIComponent(p.name)}=${encodeURIComponent(p.value)}`).join('&');
}

// Register default exporters
exportService.registerExporter(new CurlExporter());
exportService.registerExporter(new JsonExporter());
exportService.registerExporter(new MarkdownExporter());
exportService.registerExporter(new OpenApiExporter());