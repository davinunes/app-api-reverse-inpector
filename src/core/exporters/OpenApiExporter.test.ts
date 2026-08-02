import { describe, it, expect, vi, beforeEach } from 'vitest';
import { OpenApiExporter } from './OpenApiExporter';
import type { WorkspaceStoreState, CaptureStoreState } from '../stores/StoreContracts';
import { createMockRequest, createMockSettings } from '../../test/factories';

const makeWorkspace = (itemIds: string[] = ['ws-1']): WorkspaceStoreState => ({
  items: {
    'ws-1': { id: 'ws-1', requestId: 'req-1', title: 'GET /users', order: 0 }
  },
  itemIds,
  isExporting: false
});

const makeCapture = (request = createMockRequest()): CaptureStoreState => ({
  status: 'idle',
  requests: { [request.id]: request },
  requestIds: [request.id],
  totalSizeCaptured: 0
});

describe('OpenApiExporter', () => {
  let exporter: OpenApiExporter;

  beforeEach(() => {
    exporter = new OpenApiExporter();
    vi.clearAllMocks();
  });

  it('should have format name openapi', () => {
    expect(exporter.formatName).toBe('openapi');
  });

  it('should generate a valid OpenAPI 3.1 spec', async () => {
    const request = createMockRequest({ url: 'https://api.example.com/users' });
    const result = await exporter.export(makeWorkspace(), makeCapture(request), null as never, createMockSettings());

    const spec = JSON.parse(result.content as string) as {
      openapi: string;
      info: { title: string };
      paths: Record<string, unknown>;
      components: { schemas?: unknown };
    };

    expect(spec.openapi).toBe('3.1.0');
    expect(spec.info.title).toBe('AREA - API Documentation');
    expect(spec.paths['/users']).toBeDefined();
    expect(result.filename).toMatch(/\.openapi\.json$/);
  });

  it('should include path method and operation id', async () => {
    const request = createMockRequest({ url: 'https://api.example.com/users' });
    const result = await exporter.export(makeWorkspace(), makeCapture(request), null as never, createMockSettings());

    const spec = JSON.parse(result.content as string) as {
      paths: Record<string, { get: { operationId: string; summary: string } }>;
    };

    expect(spec.paths['/users'].get.operationId).toBe('get_users');
    expect(spec.paths['/users'].get.summary).toBe('GET /users');
  });

  it('should convert numeric path segments into path parameters', async () => {
    const request = createMockRequest({ url: 'https://api.example.com/users/42' });
    const result = await exporter.export(makeWorkspace(), makeCapture(request), null as never, createMockSettings());

    const spec = JSON.parse(result.content as string) as {
      paths: Record<string, { get: { parameters: Array<{ name: string; in: string }> } }>;
    };

    const pathKey = Object.keys(spec.paths)[0];
    expect(pathKey).toBe('/users/{42}');
    expect(spec.paths[pathKey].get.parameters[0].name).toBe('param1');
    expect(spec.paths[pathKey].get.parameters[0].in).toBe('path');
  });

  it('should generate response schema components when response is json', async () => {
    const request = createMockRequest({
      response: {
        status: 200,
        statusText: 'OK',
        headers: { 'content-type': 'application/json' },
        body: '{"id":1,"name":"John"}',
        mimeType: 'application/json',
        size: 25
      }
    });

    const result = await exporter.export(makeWorkspace(), makeCapture(request), null as never, createMockSettings());
    const spec = JSON.parse(result.content as string) as {
      components: { schemas: Record<string, unknown> };
      paths: Record<string, { get: { responses: Record<string, unknown> } }>;
    };

    expect(spec.components.schemas).toBeDefined();
    expect(Object.keys(spec.components.schemas).some(k => k.endsWith('Response'))).toBe(true);
    expect(spec.paths['/users'].get.responses['200']).toBeDefined();
  });

  it('should handle invalid urls gracefully', async () => {
    const request = createMockRequest({ url: 'not-a-url' });
    const result = await exporter.export(makeWorkspace(), makeCapture(request), null as never, createMockSettings());

    const spec = JSON.parse(result.content as string) as { paths: Record<string, unknown> };
    expect(spec.paths['/']).toBeDefined();
  });

  it('should produce empty path map for empty workspace', async () => {
    const emptyWorkspace: WorkspaceStoreState = { items: {}, itemIds: [], isExporting: false };
    const result = await exporter.export(emptyWorkspace, makeCapture(), null as never, createMockSettings());

    const spec = JSON.parse(result.content as string) as { paths: Record<string, unknown> };
    expect(Object.keys(spec.paths)).toHaveLength(0);
  });
});
