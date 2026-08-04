import { describe, it, expect } from 'vitest';
import { exportMergeResult } from './MergeExporter';
import type { MergeResult } from '../stores/StoreContracts';
import type { SchemaNode } from '../models';

const makeSchema = (): SchemaNode => ({
  type: 'object',
  properties: {
    id: { type: 'integer' },
    email: { type: 'string', format: 'email', isOptional: true }
  }
});

const makeResult = (): MergeResult => ({
  itemCount: 3,
  groupCount: 2,
  groups: [
    {
      method: 'GET',
      path: '/users/:id',
      url: 'https://api.example.com/users/42',
      itemCount: 2,
      requestSchema: null,
      responseSchema: makeSchema(),
      headers: { authorization: 'Bearer <SANITIZED>' },
      requestHeaders: { authorization: 'Bearer <SANITIZED>' },
      responseHeaders: { 'content-type': 'application/json' },
      firstStartTime: 1000,
      call_order: 1
    },
    {
      method: 'POST',
      path: '/users',
      url: 'https://api.example.com/users',
      itemCount: 1,
      requestSchema: makeSchema(),
      responseSchema: makeSchema(),
      headers: { authorization: 'Bearer <SANITIZED>' },
      requestHeaders: { authorization: 'Bearer <SANITIZED>' },
      responseHeaders: { 'content-type': 'application/json' },
      firstStartTime: 2000,
      call_order: 2
    }
  ]
});

describe('MergeExporter', () => {
  it('exports markdown with endpoints, headers and schemas', () => {
    const result = exportMergeResult(makeResult(), 'markdown');
    expect(result.mimeType).toBe('text/markdown');
    expect(result.filename).toMatch(/\.md$/);
    const content = result.content as string;
    expect(content).toContain('# AREA - Merge do Workspace');
    expect(content).toContain('GET /users/:id');
    expect(content).toContain('POST /users');
    expect(content).toContain('email?: string (email)');
    expect(content).toContain('Bearer <SANITIZED>');
  });

  it('exports json with grouped endpoints and optional markers', () => {
    const result = exportMergeResult(makeResult(), 'json');
    expect(result.mimeType).toBe('application/json');
    const parsed = JSON.parse(result.content as string) as {
      kind: string;
      itemCount: number;
      groupCount: number;
      groups: Array<{ call_order: number; method: string; path: string }>;
    };
    expect(parsed.kind).toBe('merge');
    expect(parsed.itemCount).toBe(3);
    expect(parsed.groupCount).toBe(2);
    expect(parsed.groups[0].call_order).toBe(1);
    expect(parsed.groups[1].call_order).toBe(2);
    expect(parsed.groups[0]).toMatchObject({ method: 'GET', path: '/users/:id' });
  });

  it('orders endpoints by call_order (first call first) in markdown', () => {
    const result = exportMergeResult(makeResult(), 'markdown');
    const content = result.content as string;
    const lines = content.split('\n').filter((l) => l.startsWith('## '));
    expect(lines[0]).toBe('## 1. GET /users/:id');
    expect(lines[1]).toBe('## 2. POST /users');
  });

  it('exports openapi spec reusing shared schema conversion', () => {
    const result = exportMergeResult(makeResult(), 'openapi');
    const spec = JSON.parse(result.content as string) as {
      openapi: string;
      paths: Record<string, Record<string, { operationId: string; parameters: Array<{ name: string }>; responses: Record<string, unknown> }>>;
      components: { schemas?: Record<string, { required?: string[] }> };
    };
    expect(spec.openapi).toBe('3.1.0');
    expect(spec.paths['/users/:id'].get.operationId).toBe('get_users');
    expect(spec.paths['/users/:id'].get.parameters[0].name).toBe('id');
    expect(spec.components.schemas).toBeDefined();
    const responseSchema = Object.values(spec.components.schemas ?? {})[0];
    expect(responseSchema.required).toEqual(['id']);
  });

  it('exports curl commands per merged endpoint', () => {
    const result = exportMergeResult(makeResult(), 'curl');
    expect(result.mimeType).toBe('application/x-shellscript');
    expect(result.filename).toMatch(/\.sh$/);
    const content = result.content as string;
    expect(content).toContain('-X GET');
    expect(content).toContain('-X POST');
    expect(content).toContain('https://api.example.com/users/42');
    expect(content).toContain('-H "authorization: Bearer <SANITIZED>"');
  });

  it('handles empty merge result', () => {
    const empty: MergeResult = { itemCount: 0, groupCount: 0, groups: [] };
    const result = exportMergeResult(empty, 'markdown');
    expect((result.content as string)).toContain('Endpoints mesclados: 0');
  });
});
