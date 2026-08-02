import type { IExporter, ExportResult } from './ExportService';
import type { SchemaNode } from '../models';
import type { SettingsStoreState, WorkspaceStoreState, CaptureStoreState } from '../stores/StoreContracts';
import { SanitizerService } from '../sanitizer/SanitizerService';
import { getWorkspaceItemsWithRequests, sanitizeHeadersForExport } from './ExportHelpers';
import { formatBytes, formatDuration } from '../utils/format';

export class MarkdownExporter implements IExporter {
  readonly formatName = 'markdown';

  async export(
    workspace: WorkspaceStoreState,
    captureStore: CaptureStoreState,
    _sanitizer: SanitizerService,
    settings: SettingsStoreState
  ): Promise<ExportResult> {
    const items = getWorkspaceItemsWithRequests(
      workspace,
      captureStore
    );

    const lines: string[] = [];
    
    // Document header
    lines.push('# AREA - Documentação da API');
    lines.push('');
    lines.push(`> Exportado em: ${new Date().toLocaleString('pt-BR')}`);
    lines.push(`> Total de endpoints: ${items.length}`);
    lines.push('');

    for (let i = 0; i < items.length; i++) {
      const { item, request } = items[i];
      const sanitized = SanitizerService.sanitizeRequest(request, settings);

      lines.push(`## ${i + 1}. ${item.title}`);
      lines.push('');
      lines.push(`**Método:** \`${request.method}\``);
      lines.push(`**Endpoint:** \`${request.url}\``);
      lines.push('');

      // Request Headers
      if (Object.keys(request.request.headers).length > 0) {
        lines.push('### Headers da Requisição');
        lines.push('');
        lines.push('| Chave | Valor |');
        lines.push('|-------|-------|');
        const reqHeaders = sanitizeHeadersForExport(request.request.headers, settings);
        for (const [key, value] of Object.entries(reqHeaders)) {
          lines.push(`| ${key} | ${value} |`);
        }
        lines.push('');
      }

      // Request Body
      if (request.request.body) {
        lines.push('### Body da Requisição');
        lines.push('');
        lines.push('```json');
        lines.push(request.request.body);
        lines.push('```');
        lines.push('');
      }

      // Response
      if (request.response) {
        lines.push(`### Response (${request.response.status} ${request.response.statusText})`);
        lines.push('');

        if (Object.keys(request.response.headers).length > 0) {
          lines.push('#### Headers da Resposta');
          lines.push('');
          lines.push('| Chave | Valor |');
          lines.push('|-------|-------|');
          const resHeaders = sanitizeHeadersForExport(request.response.headers, settings);
          for (const [key, value] of Object.entries(resHeaders)) {
            lines.push(`| ${key} | ${value} |`);
          }
          lines.push('');
        }

        if (request.response.body) {
          lines.push('#### Body da Resposta');
          lines.push('');
          lines.push('```json');
          lines.push(request.response.body);
          lines.push('```');
          lines.push('');
        }
      }

      // Schema
      if (sanitized.responseSchema || sanitized.requestSchema) {
        lines.push('### Schema');
        lines.push('');
        if (sanitized.responseSchema) {
          lines.push('#### Response Schema');
          lines.push('');
          lines.push('```json');
          lines.push(JSON.stringify(this.schemaNodeToJson(sanitized.responseSchema), null, 2));
          lines.push('```');
          lines.push('');
        }
        if (sanitized.requestSchema) {
          lines.push('#### Request Schema');
          lines.push('');
          lines.push('```json');
          lines.push(JSON.stringify(this.schemaNodeToJson(sanitized.requestSchema), null, 2));
          lines.push('```');
          lines.push('');
        }
      }

      // Metadata
      lines.push('---');
      lines.push('');
      lines.push('**Metadados:**');
      lines.push('');
      lines.push(`- **Duração:** ${request.timing.duration !== undefined ? formatDuration(request.timing.duration) : 'N/A'}`);
      lines.push(`- **Tamanho Request:** ${formatBytes(request.request.size)}`);
      lines.push(`- **Tamanho Response:** ${request.response ? formatBytes(request.response.size) : 'N/A'}`);
      lines.push(`- **Content-Type:** ${request.response?.mimeType ?? request.request.mimeType ?? 'N/A'}`);
      lines.push(`- **Timestamp:** ${new Date(request.timing.startTime).toLocaleString('pt-BR')}`);
      lines.push('');
    }

    const content = lines.join('\n');
    return {
      content,
      filename: `area-export-${Date.now()}.md`,
      mimeType: 'text/markdown'
    };
  }

  private schemaNodeToJson(node: SchemaNode): SchemaNode | null {
    if (!node) return null;
    
    let properties: Record<string, SchemaNode> | undefined;
    if (node.properties) {
      properties = {};
      for (const [key, value] of Object.entries(node.properties)) {
        const converted = this.schemaNodeToJson(value);
        if (converted) properties[key] = converted;
      }
    }
    
    return {
      type: node.type,
      isOptional: node.isOptional,
      format: node.format,
      properties,
      items: node.items ? this.schemaNodeToJson(node.items) ?? undefined : undefined
    };
  }
}