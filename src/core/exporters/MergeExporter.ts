import type { ExportResult } from './ExportService';
import type { MergeResult, MergeEndpointGroup } from '../stores/StoreContracts';
import { schemaNodeToMarkdown } from './schemaToMarkdown';
import { schemaNodeToOpenApi } from './schemaToOpenApi';

export type MergeExportFormat = 'markdown' | 'json' | 'openapi' | 'curl';

/**
 * The merge groups already carry a `call_order` (assigned in MergeService,
 * ordered by the timestamp of each group's first call). This sorts the groups
 * by call_order so the exported endpoints appear in call order, with call_order 1
 * being the first endpoint called.
 */
function orderedGroups(result: MergeResult): Array<MergeEndpointGroup & { call_order: number }> {
  return result.groups
    .slice()
    .sort((a, b) => (a.call_order ?? 0) - (b.call_order ?? 0))
    .map((group) => ({ ...group, call_order: group.call_order ?? 0 }));
}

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
  const groups = orderedGroups(result);
  return {
    exportedAt: new Date().toISOString(),
    kind: 'merge',
    itemCount: result.itemCount,
    groupCount: result.groupCount,
    groups: groups.map((group) => ({
      call_order: group.call_order,
      method: group.method,
      path: group.path,
      url: group.url,
      itemCount: group.itemCount,
      firstStartTime: group.firstStartTime ?? null,
      requestSchema: group.requestSchema ?? null,
      responseSchema: group.responseSchema ?? null,
      headers: group.headers
    }))
  };
}

function toOpenApi(result: MergeResult): Record<string, unknown> {
  const groups = orderedGroups(result);
  const paths: Record<string, Record<string, unknown>> = {};
  const schemas: Record<string, unknown> = {};

  for (const group of groups) {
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
      summary: `${group.method} ${group.path} (call_order: ${group.call_order})`,
      description: `call_order: ${group.call_order} (first call at ${group.firstStartTime ?? 'unknown'})`,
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

  const groups = orderedGroups(result);

  for (const group of groups) {
    lines.push(`## ${group.call_order}. ${group.method} ${group.path}`);
    lines.push('');

    const meta: string[] = [`**Requisições agrupadas:** ${group.itemCount}`];
    if (group.firstStartTime !== undefined) {
      meta.push(`**Primeira chamada:** ${new Date(group.firstStartTime).toLocaleString('pt-BR')}`);
    }
    meta.push(`**URL de exemplo:** \`${group.url}\``);
    lines.push(...meta);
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

  if (groups.length === 0) {
    lines.push('Nenhum endpoint mesclado.');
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

  const groups = orderedGroups(result);

  for (const group of groups) {
    lines.push(`# ${group.call_order}. ${group.method} ${group.path}`);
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
