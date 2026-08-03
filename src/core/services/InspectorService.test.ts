import { describe, it, expect, vi, beforeEach } from 'vitest';
import { InspectorService } from './InspectorService';
import { createMockRequest, createMockSettings } from '../../test/factories';

describe('InspectorService', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  describe('generateOverview', () => {
    it('should build overview data from a completed request', () => {
      const request = createMockRequest({
        url: 'https://api.example.com/users/1',
        response: {
          status: 201,
          statusText: 'Created',
          headers: { 'content-type': 'application/json' },
          body: '{"id":1}',
          mimeType: 'application/json',
          size: 10
        }
      });

      const overview = InspectorService.generateOverview(request);

      expect(overview.method).toBe('GET');
      expect(overview.url).toBe('https://api.example.com/users/1');
      expect(overview.status).toBe(201);
      expect(overview.statusText).toBe('Created');
      expect(overview.duration).toBe(100);
      expect(overview.requestSize).toBe(0);
      expect(overview.responseSize).toBe(10);
      expect(overview.mimeType).toBe('application/json');
      expect(overview.timestamp).toBe(new Date(1000).toISOString());
      expect(overview.headers).toEqual({ 'content-type': 'application/json' });
    });

    it('should handle request without response', () => {
      const request = createMockRequest({ response: undefined });
      const overview = InspectorService.generateOverview(request);

      expect(overview.status).toBeNull();
      expect(overview.statusText).toBe('');
      expect(overview.responseSize).toBe(0);
    });
  });

  describe('generateRequestView', () => {
    it('should format json body', () => {
      const request = createMockRequest({
        request: {
          headers: { 'content-type': 'application/json' },
          body: '{"name":"John"}',
          mimeType: 'application/json',
          size: 16
        }
      });

      const view = InspectorService.generateRequestView(request);

      expect(view.bodyFormatted).toBe(JSON.stringify({ name: 'John' }, null, 2));
      expect(view.mimeType).toBe('application/json');
    });

    it('should keep invalid json body as-is', () => {
      const request = createMockRequest({
        request: {
          headers: { 'content-type': 'application/json' },
          body: 'not-json',
          mimeType: 'application/json',
          size: 8
        }
      });

      const view = InspectorService.generateRequestView(request);

      expect(view.bodyFormatted).toBe('not-json');
    });

    it('should return null body when there is none', () => {
      const view = InspectorService.generateRequestView(createMockRequest());

      expect(view.body).toBeNull();
      expect(view.bodyFormatted).toBeNull();
    });

    it('should extract path parameters from numeric ids', () => {
      const request = createMockRequest({ url: 'https://api.example.com/users/42' });

      const view = InspectorService.generateRequestView(request);

      expect(view.pathParameters).toEqual([{ name: 'param1', value: '42' }]);
    });

    it('should extract path parameters from uuids', () => {
      const uuid = '123e4567-e89b-12d3-a456-426614174000';
      const request = createMockRequest({ url: `https://api.example.com/users/${uuid}` });

      const view = InspectorService.generateRequestView(request);

      expect(view.pathParameters).toEqual([{ name: 'id1', value: uuid }]);
    });

    it('should handle invalid url without throwing', () => {
      const request = createMockRequest({ url: 'not-a-url' });

      const view = InspectorService.generateRequestView(request);

      expect(view.pathParameters).toEqual([]);
    });
  });

  describe('generateResponseView', () => {
    it('should build response view for a request with response', () => {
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

      const view = InspectorService.generateResponseView(request);

      expect(view.status).toBe(200);
      expect(view.statusText).toBe('OK');
      expect(view.bodyFormatted).toBe(JSON.stringify({ id: 1 }, null, 2));
    });

    it('should return empty view when there is no response', () => {
      const view = InspectorService.generateResponseView(createMockRequest({ response: undefined }));

      expect(view.status).toBe(0);
      expect(view.statusText).toBe('No response');
      expect(view.headers).toEqual({});
      expect(view.body).toBeNull();
      expect(view.bodyFormatted).toBeNull();
      expect(view.mimeType).toBeNull();
    });
  });

  describe('generateSchema', () => {
    const fakeSanitizer = {
      sanitizeRequest: vi.fn().mockReturnValue({ requestSchema: null, responseSchema: null, sanitizedHeaders: {} })
    };

    it('should return both request and response schema when present', () => {
      const requestSchema = { type: 'object' as const, properties: { a: { type: 'string' as const } } };
      const responseSchema = { type: 'array' as const, items: { type: 'number' as const } };
      fakeSanitizer.sanitizeRequest.mockReturnValue({
        requestSchema,
        responseSchema,
        sanitizedHeaders: {}
      });

      const schema = InspectorService.generateSchema(createMockRequest(), fakeSanitizer, createMockSettings());

      expect(schema.requestSchema).toEqual(requestSchema);
      expect(schema.responseSchema).toEqual(responseSchema);
    });

    it('should return request schema when no response schema', () => {
      const requestSchema = { type: 'object' as const, properties: { a: { type: 'string' as const } } };
      fakeSanitizer.sanitizeRequest.mockReturnValue({
        requestSchema,
        responseSchema: undefined,
        sanitizedHeaders: {}
      });

      const schema = InspectorService.generateSchema(createMockRequest(), fakeSanitizer, createMockSettings());

      expect(schema.requestSchema).toEqual(requestSchema);
      expect(schema.responseSchema).toBeNull();
    });

    it('should return response schema when no request schema', () => {
      const responseSchema = { type: 'array' as const, items: { type: 'number' as const } };
      fakeSanitizer.sanitizeRequest.mockReturnValue({
        requestSchema: undefined,
        responseSchema,
        sanitizedHeaders: {}
      });

      const schema = InspectorService.generateSchema(createMockRequest(), fakeSanitizer, createMockSettings());

      expect(schema.requestSchema).toBeNull();
      expect(schema.responseSchema).toEqual(responseSchema);
    });

    it('should return null schemas when sanitizer throws', () => {
      fakeSanitizer.sanitizeRequest.mockImplementation(() => {
        throw new Error('boom');
      });

      const schema = InspectorService.generateSchema(createMockRequest(), fakeSanitizer, createMockSettings());

      expect(schema.requestSchema).toBeNull();
      expect(schema.responseSchema).toBeNull();
    });
  });

  describe('generateInspectorView', () => {
    it('should assemble the complete view', () => {
      const fakeSanitizer = {
        sanitizeRequest: vi.fn().mockReturnValue({ requestSchema: null, responseSchema: null, sanitizedHeaders: {} })
      };

      const view = InspectorService.generateInspectorView(createMockRequest(), fakeSanitizer, createMockSettings());

      expect(view.overview.method).toBe('GET');
      expect(view.request.body).toBeNull();
      expect(view.response.status).toBe(200);
      expect(view.requestSchema).toBeNull();
      expect(view.responseSchema).toBeNull();
      expect(view.raw.request).toBeDefined();
    });

    it('should include both schemas in the assembled view', () => {
      const requestSchema = { type: 'object' as const, properties: { name: { type: 'string' as const } } };
      const responseSchema = { type: 'object' as const, properties: { id: { type: 'integer' as const } } };
      const fakeSanitizer = {
        sanitizeRequest: vi.fn().mockReturnValue({ requestSchema, responseSchema, sanitizedHeaders: {} })
      };

      const view = InspectorService.generateInspectorView(createMockRequest(), fakeSanitizer, createMockSettings());

      expect(view.requestSchema).toEqual(requestSchema);
      expect(view.responseSchema).toEqual(responseSchema);
    });
  });
});
