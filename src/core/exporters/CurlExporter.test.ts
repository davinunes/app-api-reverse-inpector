import { describe, it, expect, vi, beforeEach } from 'vitest';
import { CurlExporter } from './CurlExporter';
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

describe('CurlExporter', () => {
  let exporter: CurlExporter;

  beforeEach(() => {
    exporter = new CurlExporter();
    vi.clearAllMocks();
  });

  it('should have format name curl', () => {
    expect(exporter.formatName).toBe('curl');
  });

  it('should generate a curl command with method and url', async () => {
    const request = createMockRequest({ url: 'https://api.example.com/users' });
    const result = await exporter.export(makeWorkspace(), makeCapture(request), null as never, createMockSettings());

    const content = result.content as string;
    expect(content).toContain('# Workspace Export');
    expect(content).toContain('# 1. GET /users');
    expect(content).toContain('curl');
    expect(content).toContain('-X GET');
    expect(content).toContain('"https://api.example.com/users"');
    expect(result.filename).toMatch(/\.sh$/);
    expect(result.mimeType).toBe('application/x-shellscript');
  });

  it('should include query parameters in the url', async () => {
    const request = createMockRequest({
      url: 'https://api.example.com/search',
      request: {
        headers: {},
        body: null,
        mimeType: 'application/json',
        size: 0,
        queryParameters: [{ name: 'q', value: 'hello world' }]
      }
    });

    const result = await exporter.export(makeWorkspace(), makeCapture(request), null as never, createMockSettings());

    expect(result.content).toContain('?q=hello%20world');
  });

  it('should include sanitized headers', async () => {
    const request = createMockRequest({
      request: {
        headers: { 'content-type': 'application/json', authorization: 'Bearer secret' },
        body: null,
        mimeType: 'application/json',
        size: 0
      }
    });

    const result = await exporter.export(makeWorkspace(), makeCapture(request), null as never, createMockSettings());

    expect(result.content).toContain('-H "content-type: application/json"');
    expect(result.content).toContain('Bearer <SANITIZED>');
  });

  it('should include escaped body for POST requests', async () => {
    const request = createMockRequest({
      method: 'POST',
      request: {
        headers: { 'content-type': 'application/json' },
        body: '{"name":"John"}',
        mimeType: 'application/json',
        size: 16
      }
    });

    const result = await exporter.export(makeWorkspace(), makeCapture(request), null as never, createMockSettings());

    expect(result.content).toContain('-d \'{"name":"John"}\'');
  });

  it('should not include body for GET requests', async () => {
    const request = createMockRequest({
      request: {
        headers: {},
        body: '{"name":"John"}',
        mimeType: 'application/json',
        size: 16
      }
    });

    const result = await exporter.export(makeWorkspace(), makeCapture(request), null as never, createMockSettings());

    expect(result.content).not.toContain('-d');
  });

  it('should skip workspace items without a captured request', async () => {
    const workspace: WorkspaceStoreState = {
      items: {
        'ws-1': { id: 'ws-1', requestId: 'req-missing', title: 'GET /x', order: 0 }
      },
      itemIds: ['ws-1'],
      isExporting: false
    };

    const result = await exporter.export(workspace, makeCapture(), null as never, createMockSettings());

    expect(result.content).not.toContain('# 1.');
  });
});
