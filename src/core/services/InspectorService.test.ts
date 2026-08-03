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

    it('should build request skeleton with method, url, headers and body schema', () => {
      const requestSchema = { type: 'object' as const, properties: { a: { type: 'string' as const } } };
      fakeSanitizer.sanitizeRequest.mockReturnValue({
        requestSchema,
        responseSchema: undefined,
        sanitizedHeaders: {}
      });

      const schema = InspectorService.generateSchema(createMockRequest(), fakeSanitizer, createMockSettings());

      expect(schema.requestSchema).not.toBeNull();
      expect(schema.requestSchema!.type).toBe('object');
      expect(schema.requestSchema!.properties!.method.type).toBe('string');
      expect(schema.requestSchema!.properties!.method.value).toBe('GET');
      expect(schema.requestSchema!.properties!.url.type).toBe('string');
      expect(schema.requestSchema!.properties!.url.value).toBe('https://api.example.com/users');
      expect(schema.requestSchema!.properties!.headers.type).toBe('object');
      expect(schema.requestSchema!.properties!.headers.properties!['content-type'].value).toBe('application/json');
      expect(schema.requestSchema!.properties!.body).toEqual(requestSchema);
    });

    it('should sanitize sensitive headers in request skeleton', () => {
      const request = createMockRequest({
        request: {
          headers: {
            'authorization': 'Bearer secret-token',
            'content-type': 'application/json'
          },
          body: null,
          mimeType: 'application/json',
          size: 0
        }
      });

      const schema = InspectorService.generateSchema(request, fakeSanitizer, createMockSettings());

      const headers = schema.requestSchema!.properties!.headers.properties!;
      expect(headers.authorization.value).toBe('Bearer <SANITIZED>');
      expect(headers['content-type'].value).toBe('application/json');
    });

    it('should sanitize sensitive headers in response skeleton', () => {
      const request = createMockRequest({
        response: {
          ...createMockRequest().response!,
          headers: {
            'content-type': 'application/json',
            'set-cookie': 'session=abc123; HttpOnly'
          }
        }
      });

      const schema = InspectorService.generateSchema(request, fakeSanitizer, createMockSettings());

      const headers = schema.responseSchema!.properties!.headers.properties!;
      expect(headers['set-cookie'].value).toBe('<SANITIZED>');
      expect(headers['content-type'].value).toBe('application/json');
    });

    it('should mark body as raw when there is a body but no inferred schema', () => {
      const request = createMockRequest({
        request: {
          headers: {},
          body: 'plain text',
          mimeType: 'text/plain',
          size: 10
        }
      });
      fakeSanitizer.sanitizeRequest.mockReturnValue({
        requestSchema: undefined,
        responseSchema: undefined,
        sanitizedHeaders: {}
      });

      const schema = InspectorService.generateSchema(request, fakeSanitizer, createMockSettings());

      expect(schema.requestSchema!.properties!.body.type).toBe('raw');
    });

    it('should mark body as null when there is no body', () => {
      const schema = InspectorService.generateSchema(createMockRequest(), fakeSanitizer, createMockSettings());

      expect(schema.requestSchema!.properties!.body.type).toBe('null');
    });

    it('should build response skeleton with status, headers and body schema', () => {
      const responseSchema = { type: 'object' as const, properties: { id: { type: 'integer' as const } } };
      fakeSanitizer.sanitizeRequest.mockReturnValue({
        requestSchema: undefined,
        responseSchema,
        sanitizedHeaders: {}
      });

      const schema = InspectorService.generateSchema(createMockRequest(), fakeSanitizer, createMockSettings());

      expect(schema.responseSchema).not.toBeNull();
      expect(schema.responseSchema!.type).toBe('object');
      expect(schema.responseSchema!.properties!.status.type).toBe('integer');
      expect(schema.responseSchema!.properties!.status.value).toBe(200);
      expect(schema.responseSchema!.properties!.headers.type).toBe('object');
      expect(schema.responseSchema!.properties!.body).toEqual(responseSchema);
    });

    it('should return null response schema when there is no response', () => {
      const schema = InspectorService.generateSchema(
        createMockRequest({ response: undefined }),
        fakeSanitizer,
        createMockSettings()
      );

      expect(schema.responseSchema).toBeNull();
    });

    it('should include query parameters in request skeleton when present', () => {
      const request = createMockRequest({
        request: {
          headers: {},
          body: null,
          queryParameters: [{ name: 'page', value: '1' }],
          mimeType: undefined,
          size: 0
        }
      });

      const schema = InspectorService.generateSchema(request, fakeSanitizer, createMockSettings());

      const queryParams = schema.requestSchema!.properties!.queryParameters!;
      expect(queryParams.type).toBe('array');
      expect(queryParams.items!.properties!.name.value).toBe('page');
      expect(queryParams.items!.properties!.value.value).toBe('1');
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
      expect(view.requestSchema).not.toBeNull();
      expect(view.responseSchema).not.toBeNull();
      expect(view.raw.request).toBeDefined();
    });

    it('should include both schemas in the assembled view', () => {
      const requestSchema = { type: 'object' as const, properties: { name: { type: 'string' as const } } };
      const responseSchema = { type: 'object' as const, properties: { id: { type: 'integer' as const } } };
      const fakeSanitizer = {
        sanitizeRequest: vi.fn().mockReturnValue({ requestSchema, responseSchema, sanitizedHeaders: {} })
      };

      const view = InspectorService.generateInspectorView(createMockRequest(), fakeSanitizer, createMockSettings());

      expect(view.requestSchema!.properties!.body).toEqual(requestSchema);
      expect(view.responseSchema!.properties!.body).toEqual(responseSchema);
    });
  });
});
