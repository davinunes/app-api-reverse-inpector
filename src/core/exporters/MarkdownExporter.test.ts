import { describe, it, expect, vi, beforeEach } from 'vitest';
import { MarkdownExporter } from './MarkdownExporter';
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

describe('MarkdownExporter', () => {
  let exporter: MarkdownExporter;

  beforeEach(() => {
    exporter = new MarkdownExporter();
    vi.clearAllMocks();
  });

  it('should have format name markdown', () => {
    expect(exporter.formatName).toBe('markdown');
  });

  it('should generate markdown documentation with endpoint info', async () => {
    const request = createMockRequest({ url: 'https://api.example.com/users' });
    const result = await exporter.export(makeWorkspace(), makeCapture(request), null as never, createMockSettings());

    const content = result.content as string;
    expect(content).toContain('# AREA - Documentação da API');
    expect(content).toContain('## 1. GET /users');
    expect(content).toContain('**Método:** `GET`');
    expect(content).toContain('**Endpoint:** `https://api.example.com/users`');
    expect(result.filename).toMatch(/\.md$/);
    expect(result.mimeType).toBe('text/markdown');
  });

  it('should include sanitized request headers table', async () => {
    const request = createMockRequest({
      request: {
        headers: { 'content-type': 'application/json', authorization: 'Bearer secret' },
        body: null,
        mimeType: 'application/json',
        size: 0
      }
    });

    const result = await exporter.export(makeWorkspace(), makeCapture(request), null as never, createMockSettings());
    const content = result.content as string;

    expect(content).toContain('### Headers da Requisição');
    expect(content).toContain('Bearer <SANITIZED>');
  });

  it('should include response body when present', async () => {
    const request = createMockRequest();
    const result = await exporter.export(makeWorkspace(), makeCapture(request), null as never, createMockSettings());

    expect(result.content).toContain('### Response (200 OK)');
    expect(result.content).toContain('{"id":1,"name":"John"}');
  });

  it('should include schema section when schemas exist', async () => {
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

    expect(result.content).toContain('### Schema');
    expect(result.content).toContain('#### Response Schema');
  });

  it('should include metadata section', async () => {
    const result = await exporter.export(makeWorkspace(), makeCapture(), null as never, createMockSettings());

    const content = result.content as string;
    expect(content).toContain('**Metadados:**');
    expect(content).toContain('**Duração:**');
    expect(content).toContain('**Tamanho Request:**');
  });

  it('should render optional schema properties with a question mark', async () => {
    const request = createMockRequest({
      response: {
        status: 200,
        statusText: 'OK',
        headers: { 'content-type': 'application/json' },
        body: '{"id":1,"users":[{"name":"a","email":"a@example.com"},{"name":"b"}]}',
        mimeType: 'application/json',
        size: 100
      }
    });

    const result = await exporter.export(makeWorkspace(), makeCapture(request), null as never, createMockSettings());
    const content = result.content as string;

    expect(content).toContain('```ts');
    expect(content).toContain('email?:');
  });

  it('should not include request headers section when none exist', async () => {
    const request = createMockRequest({
      request: { headers: {}, body: null, mimeType: 'application/json', size: 0 }
    });

    const result = await exporter.export(makeWorkspace(), makeCapture(request), null as never, createMockSettings());

    expect(result.content).not.toContain('### Headers da Requisição');
  });
});
