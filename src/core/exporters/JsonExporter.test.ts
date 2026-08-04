import { describe, it, expect, vi, beforeEach } from 'vitest';
import { JsonExporter } from './JsonExporter';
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

describe('JsonExporter', () => {
  let exporter: JsonExporter;

  beforeEach(() => {
    exporter = new JsonExporter();
    vi.clearAllMocks();
  });

  it('should have format name json', () => {
    expect(exporter.formatName).toBe('json');
  });

  it('should produce valid JSON with workspace and request data', async () => {
    const request = createMockRequest({ url: 'https://api.example.com/users' });
    const result = await exporter.export(makeWorkspace(), makeCapture(request), null as never, createMockSettings());

    const parsed = JSON.parse(result.content as string) as {
      exportedAt: string;
      itemCount: number;
      items: Array<{ id: string; title: string; request: { method: string; url: string } }>;
    };

    expect(parsed.itemCount).toBe(1);
    expect(parsed.items[0].id).toBe('ws-1');
    expect(parsed.items[0].title).toBe('GET /users');
    expect(parsed.items[0].request.method).toBe('GET');
    expect(parsed.items[0].request.url).toBe('https://api.example.com/users');
    expect(result.filename).toMatch(/\.json$/);
    expect(result.mimeType).toBe('application/json');
  });

  it('should include sanitized headers in the payload', async () => {
    const request = createMockRequest({
      request: {
        headers: { authorization: 'Bearer secret' },
        body: null,
        mimeType: 'application/json',
        size: 0
      }
    });

    const result = await exporter.export(makeWorkspace(), makeCapture(request), null as never, createMockSettings());
    const parsed = JSON.parse(result.content as string);

    expect(parsed.items[0].request.request.headers.authorization).toBe('Bearer <SANITIZED>');
  });

  it('should include response schema when available', async () => {
    const request = createMockRequest({
      response: {
        status: 200,
        statusText: 'OK',
        headers: { 'content-type': 'application/json' },
        body: '{"id":1}',
        mimeType: 'application/json',
        size: 10
      }
    });

    const result = await exporter.export(makeWorkspace(), makeCapture(request), null as never, createMockSettings());
    const parsed = JSON.parse(result.content as string);

     expect(parsed.items[0].request.response.status).toBe(200);
     expect(parsed.items[0].request.schema).toBeDefined();
   });

   it('should include call_order based on request start time', async () => {
     const earlyRequest = createMockRequest({
       id: 'req-early',
       url: 'https://api.example.com/users',
       timing: { startTime: 1000, endTime: 1100, duration: 100 }
     });
     const lateRequest = createMockRequest({
       id: 'req-late',
       url: 'https://api.example.com/users',
       timing: { startTime: 5000, endTime: 5100, duration: 100 }
     });

     const workspace: WorkspaceStoreState = {
       items: {
         'ws-late': { id: 'ws-late', requestId: 'req-late', title: 'late', order: 0 },
         'ws-early': { id: 'ws-early', requestId: 'req-early', title: 'early', order: 1 }
       },
       itemIds: ['ws-late', 'ws-early'],
       isExporting: false
     };
     const capture: CaptureStoreState = {
       status: 'idle',
       requests: { 'req-early': earlyRequest, 'req-late': lateRequest },
       requestIds: ['req-late', 'req-early'],
       totalSizeCaptured: 0
     };

     const result = await exporter.export(workspace, capture, null as never, createMockSettings());
     const parsed = JSON.parse(result.content as string) as {
       items: Array<{ id: string; call_order: number }>;
     };

     const early = parsed.items.find((i) => i.id === 'ws-early');
     const late = parsed.items.find((i) => i.id === 'ws-late');
     expect(early?.call_order).toBe(1);
     expect(late?.call_order).toBe(2);
   });
});
