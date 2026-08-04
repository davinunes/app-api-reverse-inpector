import type { ExportResult } from './ExportService';
import type { MergeResult, MergeEndpointGroup } from '../stores/StoreContracts';
import { schemaNodeToMarkdown } from './schemaToMarkdown';
import { schemaNodeToOpenApi } from './schemaToOpenApi';

export type MergeExportFormat = 'markdown' | 'json' | 'openapi' | 'curl';

export function exportMergeResult(result: MergeResult, format: MergeExportFormat): ExportResult {
  switch (format) {
    case 'json':
      return {
        content: JSON.stringify(toJson(result), null, 2),
        filename: `area-merge-${Date.now()}.json`,
        mimeType: 'application/json'
      };
    case 'openapi':
      return {
        content: JSON.stringify(toOpenApi(result), null, 2),
        filename: `area-merge-${Date.now()}.openapi.json`,
        mimeType: 'application/json'
      };
    case 'curl':
      return {
        content: toCurl(result),
        filename: `area-merge-${Date.now()}.sh`,
        mimeType: 'application/x-shellscript'
      };
    case 'markdown':
    default:
      return {
        content: toMarkdown(result),
        filename: `area-merge-${Date.now()}.md`,
        mimeType: 'text/markdown'
      };
  }
}

function toJson(result: MergeResult): Record<string, unknown> {
  return {
    exportedAt: new Date().toISOString(),
    kind: 'merge',
    itemCount: result.itemCount,
    groupCount: result.groupCount,
    groups: result.groups.map((group) => ({
      method: group.method,
      path: group.path,
      url: group.url,
      itemCount: group.itemCount,
      requestSchema: group.requestSchema ?? null,
      responseSchema: group.responseSchema ?? null,
      headers: group.headers
    }))
  };
}

function toOpenApi(result: MergeResult): Record<string, unknown> {
  const paths: Record<string, Record<string, unknown>> = {};
  const schemas: Record<string, unknown> = {};

  for (const group of result.groups) {
    const method = group.method.toLowerCase();
    const operationId = generateOperationId(group.method, group.path);

    if (!paths[group.path]) {
      paths[group.path] = {};
    }

    let requestBody: Record<string, unknown> | undefined = undefined;
    if (group.requestSchema) {
      const schemaName = `${operationId}Request`;
      schemas[schemaName] = schemaNodeToOpenApi(group.requestSchema);
      requestBody = {
        required: true,
        content: {
          'application/json': {
            schema: { $ref: `#/components/schemas/${schemaName}` }
          }
        }
      };
    }

    let responses: Record<string, Record<string, unknown>> = { '200': { description: 'Success' } };
    if (group.responseSchema) {
      const schemaName = `${operationId}Response`;
      schemas[schemaName] = schemaNodeToOpenApi(group.responseSchema);
      responses = {
        '200': {
          description: 'Success',
          content: {
            'application/json': {
              schema: { $ref: `#/components/schemas/${schemaName}` }
            }
          }
        }
      };
    }

    const parameters = group.path
      .split('/')
      .filter((segment) => segment.startsWith(':'))
      .map((segment) => ({
        name: segment.slice(1),
        in: 'path',
        required: true,
        schema: { type: 'string' }
      }));

    paths[group.path][method] = {
      operationId,
      summary: `${group.method} ${group.path}`,
      parameters,
      requestBody,
      responses
    };
  }

  return {
    openapi: '3.1.0',
    info: {
      title: 'AREA - Merge do Workspace',
      version: '1.0.0',
      description: 'Endpoints mesclados a partir do workspace (método + path normalizado)'
    },
    paths,
    components: {
      schemas: Object.keys(schemas).length > 0 ? schemas : undefined
    }
  };
}

function toMarkdown(result: MergeResult): string {
  const lines: string[] = [];

  lines.push('# AREA - Merge do Workspace');
  lines.push('');
  lines.push(`> Exportado em: ${new Date().toLocaleString('pt-BR')}`);
  lines.push(`> Requisições: ${result.itemCount} • Endpoints mesclados: ${result.groupCount}`);
  lines.push('');

  for (let i = 0; i < result.groups.length; i++) {
    const group = result.groups[i];

    lines.push(`## ${i + 1}. ${group.method} ${group.path}`);
    lines.push('');
    lines.push(`**URL de exemplo:** \`${group.url}\``);
    lines.push(`**Requisições agrupadas:** ${group.itemCount}`);
    lines.push('');

    if (Object.keys(group.headers).length > 0) {
      lines.push('### Headers (sanitizados)');
      lines.push('');
      lines.push('| Chave | Valor |');
      lines.push('|-------|-------|');
      for (const [key, value] of Object.entries(group.headers)) {
        lines.push(`| ${key} | ${value} |`);
      }
      lines.push('');
    }

    if (group.responseSchema) {
      lines.push('### Schema da Resposta');
      lines.push('');
      lines.push('```ts');
      lines.push(schemaNodeToMarkdown(group.responseSchema));
      lines.push('```');
      lines.push('');
    }

    if (group.requestSchema) {
      lines.push('### Schema da Requisição');
      lines.push('');
      lines.push('```ts');
      lines.push(schemaNodeToMarkdown(group.requestSchema));
      lines.push('```');
      lines.push('');
    }

    lines.push('---');
    lines.push('');
  }

  return lines.join('\n');
}

function toCurl(result: MergeResult): string {
  const lines: string[] = [];

  lines.push('# AREA - Merge do Workspace');
  lines.push('# Generated by AREA (API Reverse Engineering Assistant)');
  lines.push(`# ${result.itemCount} requisições mescladas em ${result.groupCount} endpoint(s)`);
  lines.push('');

  for (let i = 0; i < result.groups.length; i++) {
    const group = result.groups[i];
    lines.push(`# ${i + 1}. ${group.method} ${group.path}`);
    lines.push(buildCurlCommand(group));
    lines.push('');
  }

  return lines.join('\n');
}

function buildCurlCommand(group: MergeEndpointGroup): string {
  const parts: string[] = ['curl'];

  parts.push(`-X ${group.method}`);

  parts.push(`"${group.url}"`);

  for (const [key, value] of Object.entries(group.headers)) {
    parts.push(`-H "${key}: ${value}"`);
  }

  return parts.join(' \\\n      ');
}

function generateOperationId(method: string, path: string): string {
  const cleanPath = path
    .replace(/:[^/]+/g, '')
    .replace(/[^a-zA-Z0-9]/g, '_')
    .replace(/_+/g, '_')
    .replace(/^_|_$/g, '');
  return `${method.toLowerCase()}_${cleanPath || 'root'}`;
}
