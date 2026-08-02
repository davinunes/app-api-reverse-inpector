import { describe, it, expect, vi, beforeEach } from 'vitest';
import {
  ExportService,
  getWorkspaceItemsWithRequests,
  sanitizeHeadersForExport,
  escapeForShell,
  buildQueryString,
  exportService
} from './ExportService';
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

describe('ExportService', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  describe('registerExporter / export', () => {
    it('should register and invoke an exporter by format', async () => {
      const service = new ExportService();
      const fakeExporter = {
        formatName: 'fake',
        export: vi.fn().mockResolvedValue({ content: 'x', filename: 'f', mimeType: 't' })
      };

      service.registerExporter(fakeExporter);

      await service.export('fake' as never, makeWorkspace(), makeCapture(), null as never, createMockSettings());

      expect(fakeExporter.export).toHaveBeenCalled();
    });

    it('should throw when exporter is not registered', async () => {
      const service = new ExportService();

      await expect(
        service.export('openapi', makeWorkspace(), makeCapture(), null as never, createMockSettings())
      ).rejects.toThrow("Exporter for format 'openapi' not found");
    });

    it('should list registered formats', () => {
      const service = new ExportService();
      service.registerExporter({ formatName: 'a', export: vi.fn() } as never);

      expect(service.getRegisteredFormats()).toEqual(['a']);
    });

    it('should have all four default exporters registered', () => {
      const formats = exportService.getRegisteredFormats().sort();
      expect(formats).toEqual(['curl', 'json', 'markdown', 'openapi']);
    });
  });

  describe('getWorkspaceItemsWithRequests', () => {
    it('should pair workspace items with their requests', () => {
      const pairs = getWorkspaceItemsWithRequests(makeWorkspace(), makeCapture());

      expect(pairs).toHaveLength(1);
      expect(pairs[0].item.id).toBe('ws-1');
      expect(pairs[0].request.id).toBe('req-1');
    });

    it('should skip items whose request is missing', () => {
      const workspace = {
        items: {
          'ws-1': { id: 'ws-1', requestId: 'req-1', title: 'GET /users', order: 0 },
          'ws-2': { id: 'ws-2', requestId: 'req-missing', title: 'X', order: 1 }
        },
        itemIds: ['ws-1', 'ws-2'],
        isExporting: false
      };
      const capture = makeCapture();

      const pairs = getWorkspaceItemsWithRequests(workspace, capture);

      expect(pairs).toHaveLength(1);
    });
  });

  describe('sanitizeHeadersForExport', () => {
    const settings = createMockSettings({ hideAuthorization: true, hideCookies: true });

    it('should keep non-sensitive headers', () => {
      const result = sanitizeHeadersForExport({ 'content-type': 'application/json' }, settings);
      expect(result['content-type']).toBe('application/json');
    });

    it('should sanitize authorization header when enabled', () => {
      const result = sanitizeHeadersForExport({ authorization: 'Bearer secret' }, settings);
      expect(result.authorization).toBe('Bearer <SANITIZED>');
    });

    it('should sanitize cookies when enabled', () => {
      const result = sanitizeHeadersForExport({ cookie: 'a=b' }, settings);
      expect(result.cookie).toBe('<SANITIZED>');
    });

    it('should sanitize sensitive patterns', () => {
      const result = sanitizeHeadersForExport({ 'x-api-key': 'abc', token: 'xyz' }, settings);
      expect(result['x-api-key']).toBe('<SANITIZED>');
      expect(result.token).toBe('<SANITIZED>');
    });

    it('should keep authorization header when hideAuthorization is off but no pattern matches', () => {
      const permissive = createMockSettings({ hideAuthorization: false, hideCookies: false });
      const result = sanitizeHeadersForExport({ 'x-custom': 'value' }, permissive);
      expect(result['x-custom']).toBe('value');
    });
  });

  describe('escapeForShell', () => {
    it('should wrap value in single quotes', () => {
      expect(escapeForShell('hello')).toBe("'hello'");
    });

    it('should escape embedded single quotes', () => {
      expect(escapeForShell("it's")).toBe("'it'\\''s'");
    });
  });

  describe('buildQueryString', () => {
    it('should return empty string for no params', () => {
      expect(buildQueryString([])).toBe('');
    });

    it('should build encoded query string', () => {
      expect(buildQueryString([{ name: 'q', value: 'a b' }, { name: 'n', value: '1' }])).toBe(
        '?q=a%20b&n=1'
      );
    });
  });
});
