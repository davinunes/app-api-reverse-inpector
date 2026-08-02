import type { WorkspaceStoreState, CaptureStoreState, SettingsStoreState } from '../stores/StoreContracts';
import type { SanitizerService } from '../sanitizer/SanitizerService';
import { CurlExporter } from './CurlExporter';
import { JsonExporter } from './JsonExporter';
import { MarkdownExporter } from './MarkdownExporter';
import { OpenApiExporter } from './OpenApiExporter';
export {
  getWorkspaceItemsWithRequests,
  sanitizeHeadersForExport,
  escapeForShell,
  buildQueryString
} from './ExportHelpers';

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

/**
 * Strategy-based registry of workspace exporters.
 *
 * Exporters are registered by format name (markdown, json, curl, openapi) and
 * produce an ExportResult (content, filename and mime type) from the current
 * workspace and capture state.
 */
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

// Register default exporters
exportService.registerExporter(new CurlExporter());
exportService.registerExporter(new JsonExporter());
exportService.registerExporter(new MarkdownExporter());
exportService.registerExporter(new OpenApiExporter());