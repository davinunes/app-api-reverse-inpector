import type { IExporter, ExportResult } from './ExportService';
import type { SchemaNode } from '../models';
import type { SettingsStoreState, WorkspaceStoreState, CaptureStoreState } from '../stores/StoreContracts';
import { SanitizerService } from '../sanitizer/SanitizerService';
import { getWorkspaceItemsWithRequests } from './ExportHelpers';

export class OpenApiExporter implements IExporter {
  readonly formatName = 'openapi';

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

    const paths: Record<string, Record<string, unknown>> = {};
    const schemas: Record<string, unknown> = {};

    for (const { item, request } of items) {
      const sanitized = SanitizerService.sanitizeRequest(request, settings);
      const pathTemplate = this.urlToPathTemplate(request.url);
      const method = request.method.toLowerCase();

      if (!paths[pathTemplate]) {
        paths[pathTemplate] = {};
      }

      const operationId = this.generateOperationId(request.method, pathTemplate);
      
      // Generate request schema reference if exists
      let requestBody: Record<string, unknown> | undefined = undefined;
      if (sanitized.requestSchema) {
        const schemaName = `${operationId}Request`;
        schemas[schemaName] = this.schemaNodeToOpenApi(sanitized.requestSchema);
        requestBody = {
          required: true,
          content: {
            'application/json': {
              schema: { '$ref': `#/components/schemas/${schemaName}` }
            }
          }
        };
      }

      // Generate response schema reference if exists
      const responses: Record<string, Record<string, unknown>> = {
        [request.response?.status.toString() ?? '200']: {
          description: request.response?.statusText ?? 'Success'
        }
      };

      if (sanitized.responseSchema) {
        const schemaName = `${operationId}Response`;
        schemas[schemaName] = this.schemaNodeToOpenApi(sanitized.responseSchema);
        responses[request.response?.status.toString() ?? '200'].content = {
          'application/json': {
            schema: { '$ref': `#/components/schemas/${schemaName}` }
          }
        };
      }

      paths[pathTemplate][method] = {
        summary: item.title,
        operationId,
        parameters: this.extractPathParameters(request.url).map(p => ({
          name: p.name,
          in: 'path',
          required: true,
          schema: { type: 'string' }
        })),
        requestBody,
        responses
      };
    }

    const openApiSpec = {
      openapi: '3.1.0',
      info: {
        title: 'AREA - API Documentation',
        version: '1.0.0',
        description: 'Documentação gerada automaticamente pelo AREA (API Reverse Engineering Assistant)'
      },
      servers: [
        {
          url: this.extractBaseUrl(items[0]?.request?.url ?? ''),
          description: 'Servidor inferido da captura'
        }
      ],
      paths,
      components: {
        schemas: Object.keys(schemas).length > 0 ? schemas : undefined
      }
    };

    const content = JSON.stringify(openApiSpec, null, 2);
    return {
      content,
      filename: `area-export-${Date.now()}.openapi.json`,
      mimeType: 'application/json'
    };
  }

  private urlToPathTemplate(url: string): string {
    try {
      const urlObj = new URL(url);
      let path = urlObj.pathname;
      
      // Replace numeric IDs and UUIDs with path parameters
      path = path.replace(/\/([0-9]+)/g, '/{$1}');
      path = path.replace(/\/([0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12})/gi, '/{id}');
      
      return path || '/';
    } catch {
      return '/';
    }
  }

  private extractPathParameters(url: string): Array<{ name: string; in: string; required: boolean; schema: { type: string } }> {
    const params: Array<{ name: string; in: string; required: boolean; schema: { type: string } }> = [];
    try {
      const urlObj = new URL(url);
      const pathParts = urlObj.pathname.split('/').filter(Boolean);
      
      pathParts.forEach((part, index) => {
        if (/^\d+$/.test(part)) {
          params.push({ name: `param${index}`, in: 'path', required: true, schema: { type: 'string' } });
        } else if (/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(part)) {
          params.push({ name: 'id', in: 'path', required: true, schema: { type: 'string' } });
        }
      });
    } catch {
      // Ignore parsing errors
    }
    return params;
  }

  private generateOperationId(method: string, pathTemplate: string): string {
    const cleanPath = pathTemplate
      .replace(/\{[^}]+\}/g, '')
      .replace(/[^a-zA-Z0-9]/g, '_')
      .replace(/_+/g, '_')
      .replace(/^_|_$/g, '');
    return `${method.toLowerCase()}_${cleanPath || 'root'}`;
  }

  private extractBaseUrl(url: string): string {
    try {
      const urlObj = new URL(url);
      return `${urlObj.protocol}//${urlObj.host}`;
    } catch {
      return 'https://api.example.com';
    }
  }

  private schemaNodeToOpenApi(node: SchemaNode): Record<string, unknown> {
    if (!node) return { type: 'object' };

    const result: Record<string, unknown> = { type: node.type };

    if (node.format) {
      result.format = node.format;
    }

    if (node.type === 'object' && node.properties) {
      const properties: Record<string, unknown> = {};
      const required: string[] = [];
      
      for (const [key, value] of Object.entries(node.properties)) {
        properties[key] = this.schemaNodeToOpenApi(value);
        if (!value.isOptional) {
          required.push(key);
        }
      }
      
      result.properties = properties;
      
      if (required.length > 0) {
        result.required = required;
      }
    }

    if (node.type === 'array' && node.items) {
      result.items = this.schemaNodeToOpenApi(node.items);
    }

    return result;
  }
}