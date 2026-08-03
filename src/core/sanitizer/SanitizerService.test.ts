import { describe, it, expect, vi, beforeEach } from 'vitest';
import { SanitizerService } from '../sanitizer/SanitizerService';
import type { CapturedRequest, RequestId, HttpMethod } from '../../core/models';
import type { SettingsStoreState } from '../../core/stores/StoreContracts';
import type { SanitizedRequest, SchemaNode } from '../../core/schema/SchemaModels';

const createMockRequest = (overrides: Partial<CapturedRequest> = {}): CapturedRequest => ({
  id: 'req-1' as RequestId,
  method: 'GET' as HttpMethod,
  url: 'https://api.example.com/users',
  status: 'completed',
  request: {
    headers: { 'content-type': 'application/json' },
    body: null,
    mimeType: 'application/json',
    size: 0
  },
  response: {
    status: 200,
    statusText: 'OK',
    headers: { 'content-type': 'application/json' },
    body: '{"id":1,"name":"John","email":"john@example.com","active":true,"created":"2024-01-15T10:30:00Z"}',
    mimeType: 'application/json',
    size: 100
  },
  timing: {
    startTime: 1000,
    endTime: 1100,
    duration: 100
  },
  ...overrides
});

const defaultSettings: SettingsStoreState = {
  theme: 'system',
  autoGroupRequests: false,
  hideAuthorization: true,
  hideCookies: true,
  ignoredDomains: []
};

describe('SanitizerService', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  describe('sanitizeRequest - Type Inference', () => {
    it('should infer integer type', () => {
      const request = createMockRequest({
        response: {
          ...createMockRequest().response!,
          body: '{"count":42}'
        }
      });
      const result = SanitizerService.sanitizeRequest(request, defaultSettings);
      
      expect(result.responseSchema?.type).toBe('object');
      expect(result.responseSchema?.properties?.count?.type).toBe('integer');
    });

    it('should infer number type for floats', () => {
      const request = createMockRequest({
        response: {
          ...createMockRequest().response!,
          body: '{"price":19.99}'
        }
      });
      const result = SanitizerService.sanitizeRequest(request, defaultSettings);
      
      expect(result.responseSchema?.properties?.price?.type).toBe('number');
    });

    it('should infer boolean type', () => {
      const request = createMockRequest({
        response: {
          ...createMockRequest().response!,
          body: '{"active":true}'
        }
      });
      const result = SanitizerService.sanitizeRequest(request, defaultSettings);
      
      expect(result.responseSchema?.properties?.active?.type).toBe('boolean');
    });

    it('should infer string type', () => {
      const request = createMockRequest({
        response: {
          ...createMockRequest().response!,
          body: '{"name":"John"}'
        }
      });
      const result = SanitizerService.sanitizeRequest(request, defaultSettings);
      
      expect(result.responseSchema?.properties?.name?.type).toBe('string');
    });

    it('should infer null type', () => {
      const request = createMockRequest({
        response: {
          ...createMockRequest().response!,
          body: '{"data":null}'
        }
      });
      const result = SanitizerService.sanitizeRequest(request, defaultSettings);
      
      expect(result.responseSchema?.properties?.data?.type).toBe('null');
    });

    it('should infer object type with nested properties', () => {
      const request = createMockRequest({
        response: {
          ...createMockRequest().response!,
          body: '{"user":{"id":1,"name":"John"}}'
        }
      });
      const result = SanitizerService.sanitizeRequest(request, defaultSettings);
      
      expect(result.responseSchema?.properties?.user?.type).toBe('object');
      expect(result.responseSchema?.properties?.user?.properties?.id?.type).toBe('integer');
      expect(result.responseSchema?.properties?.user?.properties?.name?.type).toBe('string');
    });

    it('should infer array type with items', () => {
      const request = createMockRequest({
        response: {
          ...createMockRequest().response!,
          body: '{"items":[1,2,3]}'
        }
      });
      const result = SanitizerService.sanitizeRequest(request, defaultSettings);
      
      expect(result.responseSchema?.properties?.items?.type).toBe('array');
      expect(result.responseSchema?.properties?.items?.items?.type).toBe('integer');
    });
  });

  describe('sanitizeRequest - Format Detection', () => {
    it('should detect UUID format', () => {
      const request = createMockRequest({
        response: {
          ...createMockRequest().response!,
          body: '{"id":"550e8400-e29b-41d4-a716-446655440000"}'
        }
      });
      const result = SanitizerService.sanitizeRequest(request, defaultSettings);
      
      expect(result.responseSchema?.properties?.id?.format).toBe('uuid');
    });

    it('should detect email format', () => {
      const request = createMockRequest({
        response: {
          ...createMockRequest().response!,
          body: '{"email":"user@example.com"}'
        }
      });
      const result = SanitizerService.sanitizeRequest(request, defaultSettings);
      
      expect(result.responseSchema?.properties?.email?.format).toBe('email');
    });

    it('should detect JWT format', () => {
      const jwt = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJzdWIiOiIxMjM0NTY3ODkwIiwibmFtZSI6IkpvaG4gRG9lIiwiaWF0IjoxNTE2MjM5MDIyfQ.SflKxwRJSMeKKF2QT4fwpMeJf36POk6yJV_adQssw5c';
      const request = createMockRequest({
        response: {
          ...createMockRequest().response!,
          body: `{"token":"${jwt}"}`
        }
      });
      const result = SanitizerService.sanitizeRequest(request, defaultSettings);
      
      expect(result.responseSchema?.properties?.token?.format).toBe('jwt');
    });

    it('should detect ISO date-time format', () => {
      const request = createMockRequest({
        response: {
          ...createMockRequest().response!,
          body: '{"created":"2024-01-15T10:30:00Z"}'
        }
      });
      const result = SanitizerService.sanitizeRequest(request, defaultSettings);
      
      expect(result.responseSchema?.properties?.created?.format).toBe('date-time');
    });

    it('should detect date format', () => {
      const request = createMockRequest({
        response: {
          ...createMockRequest().response!,
          body: '{"date":"2024-01-15"}'
        }
      });
      const result = SanitizerService.sanitizeRequest(request, defaultSettings);
      
      expect(result.responseSchema?.properties?.date?.format).toBe('date');
    });

    it('should not detect format for regular strings', () => {
      const request = createMockRequest({
        response: {
          ...createMockRequest().response!,
          body: '{"name":"John Doe"}'
        }
      });
      const result = SanitizerService.sanitizeRequest(request, defaultSettings);
      
      expect(result.responseSchema?.properties?.name?.format).toBeUndefined();
    });
  });

  describe('sanitizeRequest - Array Collapsing', () => {
    it('should collapse array of identical objects', () => {
      const request = createMockRequest({
        response: {
          ...createMockRequest().response!,
          body: '{"users":[{"id":1,"name":"John"},{"id":2,"name":"Jane"},{"id":3,"name":"Bob"}]}'
        }
      });
      const result = SanitizerService.sanitizeRequest(request, defaultSettings);
      
      expect(result.responseSchema?.properties?.users?.type).toBe('array');
      expect(result.responseSchema?.properties?.users?.items?.type).toBe('object');
      expect(result.responseSchema?.properties?.users?.items?.properties?.id?.type).toBe('integer');
      expect(result.responseSchema?.properties?.users?.items?.properties?.name?.type).toBe('string');
    });

    it('should mark optional properties in collapsed array', () => {
      const request = createMockRequest({
        response: {
          ...createMockRequest().response!,
          body: '{"users":[{"id":1,"name":"John"},{"id":2,"name":"Jane","email":"jane@example.com"}]}'
        }
      });
      const result = SanitizerService.sanitizeRequest(request, defaultSettings);
      
      expect(result.responseSchema?.properties?.users?.items?.properties?.email?.isOptional).toBe(true);
    });

    it('should handle empty arrays', () => {
      const request = createMockRequest({
        response: {
          ...createMockRequest().response!,
          body: '{"users":[]}'
        }
      });
      const result = SanitizerService.sanitizeRequest(request, defaultSettings);
      
      expect(result.responseSchema?.properties?.users?.type).toBe('array');
      expect(result.responseSchema?.properties?.users?.items?.type).toBe('unknown');
    });
  });

  describe('sanitizeRequest - Header Sanitization', () => {
    it('should sanitize Authorization header when enabled', () => {
      const request = createMockRequest({
        request: {
          ...createMockRequest().request,
          headers: { 'authorization': 'Bearer secret-token', 'content-type': 'application/json' }
        }
      });
      const result = SanitizerService.sanitizeRequest(request, defaultSettings);
      
      expect(result.sanitizedHeaders['authorization']).toBe('Bearer <SANITIZED>');
      expect(result.sanitizedHeaders['content-type']).toBe('application/json');
    });

    it('should sanitize Cookie header when enabled', () => {
      const request = createMockRequest({
        request: {
          ...createMockRequest().request,
          headers: { 'cookie': 'session=abc123', 'content-type': 'application/json' }
        }
      });
      const result = SanitizerService.sanitizeRequest(request, defaultSettings);
      
      expect(result.sanitizedHeaders['cookie']).toBe('<SANITIZED>');
    });

    it('should sanitize Set-Cookie header when enabled', () => {
      const request = createMockRequest({
        response: {
          ...createMockRequest().response!,
          headers: { 'set-cookie': 'session=abc123; HttpOnly', 'content-type': 'application/json' }
        }
      });
      const result = SanitizerService.sanitizeRequest(request, defaultSettings);
      
      expect(result.sanitizedHeaders['set-cookie']).toBe('<SANITIZED>');
    });

    it('should sanitize headers containing sensitive keywords', () => {
      const request = createMockRequest({
        request: {
          ...createMockRequest().request,
          headers: { 'x-api-key': 'secret-key', 'x-custom-token': 'token-value', 'content-type': 'application/json' }
        }
      });
      const result = SanitizerService.sanitizeRequest(request, defaultSettings);
      
      expect(result.sanitizedHeaders['x-api-key']).toBe('<SANITIZED>');
      expect(result.sanitizedHeaders['x-custom-token']).toBe('<SANITIZED>');
    });

    it('should not sanitize when settings disabled', () => {
      const request = createMockRequest({
        request: {
          ...createMockRequest().request,
          headers: { 'authorization': 'Bearer secret-token' }
        }
      });
      const settingsNoSanitize = { ...defaultSettings, hideAuthorization: false, hideCookies: false };
      const result = SanitizerService.sanitizeRequest(request, settingsNoSanitize);
      
      expect(result.sanitizedHeaders['authorization']).toBe('Bearer secret-token');
    });
  });

  describe('sanitizeRequest - MimeType Fallback', () => {
    it('should infer response schema when mimeType is empty but content-type header is json', () => {
      const request = createMockRequest({
        request: {
          headers: { 'content-type': 'application/json' },
          body: '{"name":"John"}',
          mimeType: '',
          size: 16
        },
        response: {
          ...createMockRequest().response!,
          mimeType: ''
        }
      });
      const result = SanitizerService.sanitizeRequest(request, defaultSettings);

      expect(result.requestSchema?.type).toBe('object');
      expect(result.requestSchema?.properties?.name?.type).toBe('string');
    });

    it('should infer request schema when mimeType is undefined but body parses as json', () => {
      const request = createMockRequest({
        request: {
          headers: {},
          body: '{"page":1,"limit":10}',
          mimeType: undefined,
          size: 20
        }
      });
      const result = SanitizerService.sanitizeRequest(request, defaultSettings);

      expect(result.requestSchema?.type).toBe('object');
      expect(result.requestSchema?.properties?.page?.type).toBe('integer');
    });

    it('should not infer schema when content-type is not json', () => {
      const request = createMockRequest({
        request: {
          headers: { 'content-type': 'text/plain' },
          body: 'plain text body',
          mimeType: 'text/plain',
          size: 14
        },
        response: {
          ...createMockRequest().response!,
          headers: { 'content-type': 'text/html' },
          body: '<html><body>hi</body></html>',
          mimeType: 'text/html',
          size: 20
        }
      });
      const result = SanitizerService.sanitizeRequest(request, defaultSettings);

      expect(result.requestSchema).toBeUndefined();
      expect(result.responseSchema).toBeUndefined();
    });

    it('should not infer schema for empty body', () => {
      const request = createMockRequest({
        request: {
          headers: { 'content-type': 'application/json' },
          body: null,
          mimeType: 'application/json',
          size: 0
        },
        response: {
          ...createMockRequest().response!,
          body: '',
          mimeType: 'application/json',
          size: 0
        }
      });
      const result = SanitizerService.sanitizeRequest(request, defaultSettings);

      expect(result.requestSchema).toBeUndefined();
      expect(result.responseSchema).toBeUndefined();
    });
  });

  describe('detached method invocation', () => {
    it('should work when sanitizeRequest is invoked via an object wrapper', () => {
      const request = createMockRequest({
        response: {
          ...createMockRequest().response!,
          body: '{"id":1,"name":"John"}'
        }
      });

      const sanitizer = { sanitizeRequest: SanitizerService.sanitizeRequest };
      const result = sanitizer.sanitizeRequest(request, defaultSettings);

      expect(result.responseSchema?.type).toBe('object');
      expect(result.responseSchema?.properties?.id?.type).toBe('integer');
      expect(result.responseSchema?.properties?.name?.type).toBe('string');
    });

    it('should sanitize headers when invoked via an object wrapper', () => {
      const request = createMockRequest({
        request: {
          headers: { 'authorization': 'Bearer secret', 'content-type': 'application/json' },
          body: null,
          mimeType: 'application/json',
          size: 0
        }
      });

      const sanitizer = { sanitizeRequest: SanitizerService.sanitizeRequest };
      const result = sanitizer.sanitizeRequest(request, defaultSettings);

      expect(result.sanitizedHeaders['authorization']).toBe('Bearer <SANITIZED>');
    });
  });

  describe('mergeSanitizedRequests', () => {
    it('should merge identical schemas', () => {
      const schema1: SanitizedRequest = {
        requestSchema: undefined,
        responseSchema: { type: 'object', properties: { id: { type: 'integer' }, name: { type: 'string' } } } as SchemaNode,
        sanitizedHeaders: {}
      };
      const schema2: SanitizedRequest = {
        requestSchema: undefined,
        responseSchema: { type: 'object', properties: { id: { type: 'integer' }, name: { type: 'string' } } } as SchemaNode,
        sanitizedHeaders: {}
      };

      const result = SanitizerService.mergeSanitizedRequests([schema1, schema2]);
      
      expect(result.responseSchema?.properties?.id?.type).toBe('integer');
      expect(result.responseSchema?.properties?.name?.type).toBe('string');
    });

    it('should mark optional fields when missing in one schema', () => {
      const schema1: SanitizedRequest = {
        requestSchema: undefined,
        responseSchema: { type: 'object', properties: { id: { type: 'integer' }, name: { type: 'string' } } } as SchemaNode,
        sanitizedHeaders: {}
      };
      const schema2: SanitizedRequest = {
        requestSchema: undefined,
        responseSchema: { type: 'object', properties: { id: { type: 'integer' } } } as SchemaNode,
        sanitizedHeaders: {}
      };

      const result = SanitizerService.mergeSanitizedRequests([schema1, schema2]);
      
      expect(result.responseSchema?.properties?.name?.isOptional).toBe(true);
    });

    it('should add new fields from second schema as optional', () => {
      const schema1: SanitizedRequest = {
        requestSchema: undefined,
        responseSchema: { type: 'object', properties: { id: { type: 'integer' } } } as SchemaNode,
        sanitizedHeaders: {}
      };
      const schema2: SanitizedRequest = {
        requestSchema: undefined,
        responseSchema: { type: 'object', properties: { id: { type: 'integer' }, email: { type: 'string', format: 'email' } } } as SchemaNode,
        sanitizedHeaders: {}
      };

      const result = SanitizerService.mergeSanitizedRequests([schema1, schema2]);
      
      expect(result.responseSchema?.properties?.email?.isOptional).toBe(true);
      expect(result.responseSchema?.properties?.email?.format).toBe('email');
    });

    it('should handle type conflicts by returning unknown', () => {
      const schema1: SanitizedRequest = {
        requestSchema: undefined,
        responseSchema: { type: 'object', properties: { id: { type: 'integer' } } } as SchemaNode,
        sanitizedHeaders: {}
      };
      const schema2: SanitizedRequest = {
        requestSchema: undefined,
        responseSchema: { type: 'object', properties: { id: { type: 'string' } } } as SchemaNode,
        sanitizedHeaders: {}
      };

      const result = SanitizerService.mergeSanitizedRequests([schema1, schema2]);
      
      expect(result.responseSchema?.properties?.id?.type).toBe('unknown');
    });

    it('should merge array items schemas', () => {
      const schema1: SanitizedRequest = {
        requestSchema: undefined,
        responseSchema: { type: 'object', properties: { items: { type: 'array', items: { type: 'object', properties: { id: { type: 'integer' } } } } } } as SchemaNode,
        sanitizedHeaders: {}
      };
      const schema2: SanitizedRequest = {
        requestSchema: undefined,
        responseSchema: { type: 'object', properties: { items: { type: 'array', items: { type: 'object', properties: { id: { type: 'integer' }, name: { type: 'string' } } } } } } as SchemaNode,
        sanitizedHeaders: {}
      };

      const result = SanitizerService.mergeSanitizedRequests([schema1, schema2]);
      
      expect(result.responseSchema?.properties?.items?.items?.properties?.name?.isOptional).toBe(true);
    });
  });

  describe('mergeSchemas', () => {
    it('should merge identical schemas', () => {
      const schema1: SchemaNode = {
        type: 'object',
        properties: { id: { type: 'integer' }, name: { type: 'string' } }
      };
      const schema2: SchemaNode = {
        type: 'object',
        properties: { id: { type: 'integer' }, name: { type: 'string' } }
      };

      const result = SanitizerService.mergeSchemas([schema1, schema2]);

      expect(result.type).toBe('object');
      expect((result.properties?.id as SchemaNode).type).toBe('integer');
      expect((result.properties?.name as SchemaNode).type).toBe('string');
      expect((result.properties?.id as SchemaNode).isOptional).toBeUndefined();
    });

    it('should mark a property missing in one schema as optional', () => {
      const schema1: SchemaNode = {
        type: 'object',
        properties: { id: { type: 'integer' }, name: { type: 'string' } }
      };
      const schema2: SchemaNode = {
        type: 'object',
        properties: { id: { type: 'integer' } }
      };

      const result = SanitizerService.mergeSchemas([schema1, schema2]);

      expect((result.properties?.name as SchemaNode).isOptional).toBe(true);
      expect((result.properties?.id as SchemaNode).isOptional).toBeUndefined();
    });

    it('should add a property present only in the second schema as optional', () => {
      const schema1: SchemaNode = {
        type: 'object',
        properties: { id: { type: 'integer' } }
      };
      const schema2: SchemaNode = {
        type: 'object',
        properties: { id: { type: 'integer' }, email: { type: 'string', format: 'email' } }
      };

      const result = SanitizerService.mergeSchemas([schema1, schema2]);

      expect((result.properties?.email as SchemaNode).isOptional).toBe(true);
      expect((result.properties?.email as SchemaNode).format).toBe('email');
    });

    it('should resolve conflicting types to unknown', () => {
      const schema1: SchemaNode = {
        type: 'object',
        properties: { id: { type: 'integer' } }
      };
      const schema2: SchemaNode = {
        type: 'object',
        properties: { id: { type: 'string' } }
      };

      const result = SanitizerService.mergeSchemas([schema1, schema2]);

      expect((result.properties?.id as SchemaNode).type).toBe('unknown');
    });

    it('should merge divergent JSON payloads into a unified schema', () => {
      const request1 = createMockRequest({
        response: {
          status: 200,
          statusText: 'OK',
          headers: { 'content-type': 'application/json' },
          body: '{"id":1,"name":"Alice","email":"alice@example.com","roles":[{"code":"admin","level":1},{"code":"user","level":2,"expiresAt":"2026-01-01T00:00:00Z"}]}',
          mimeType: 'application/json',
          size: 200
        }
      });
      const request2 = createMockRequest({
        response: {
          status: 200,
          statusText: 'OK',
          headers: { 'content-type': 'application/json' },
          body: '{"id":2,"name":"Bob","active":true,"roles":[{"code":"guest","level":0}]}',
          mimeType: 'application/json',
          size: 150
        }
      });

      const schema1 = SanitizerService.sanitizeRequest(request1, defaultSettings).responseSchema!;
      const schema2 = SanitizerService.sanitizeRequest(request2, defaultSettings).responseSchema!;

      const result = SanitizerService.mergeSchemas([schema1, schema2]);

      const props = result.properties as Readonly<Record<string, SchemaNode>>;
      expect(props.email.isOptional).toBe(true);
      expect(props.active.isOptional).toBe(true);
      expect(props.id.type).toBe('integer');
      expect(props.name.type).toBe('string');

      const rolesItems = props.roles.items as SchemaNode;
      const rolesProps = rolesItems.properties as Readonly<Record<string, SchemaNode>>;
      expect(rolesProps.code.type).toBe('string');
      expect(rolesProps.expiresAt.isOptional).toBe(true);
    });

    it('should return unknown for empty input', () => {
      expect(SanitizerService.mergeSchemas([]).type).toBe('unknown');
    });
  });

  describe('mutability', () => {
    it('should not mutate the original request', () => {
      const request = createMockRequest({
        response: {
          ...createMockRequest().response!,
          body: '{"id":1,"name":"John"}'
        }
      });
      const originalBody = request.response?.body;
      
      SanitizerService.sanitizeRequest(request, defaultSettings);
      
      expect(request.response?.body).toBe(originalBody);
    });

    it('should not mutate original schemas when merging', () => {
      const schema1: SanitizedRequest = {
        requestSchema: undefined,
        responseSchema: { type: 'object', properties: { id: { type: 'integer' } } } as SchemaNode,
        sanitizedHeaders: {}
      };
      const schema2: SanitizedRequest = {
        requestSchema: undefined,
        responseSchema: { type: 'object', properties: { id: { type: 'integer' }, name: { type: 'string' } } } as SchemaNode,
        sanitizedHeaders: {}
      };

      const originalSchema1 = JSON.parse(JSON.stringify(schema1));
      const originalSchema2 = JSON.parse(JSON.stringify(schema2));
      
      SanitizerService.mergeSanitizedRequests([schema1, schema2]);
      
      expect(schema1.responseSchema).toEqual(originalSchema1.responseSchema);
      expect(schema2.responseSchema).toEqual(originalSchema2.responseSchema);
    });
  });
});