import type { CapturedRequest } from '../models';
import type { SchemaNode, SanitizedRequest } from '../schema/SchemaModels';
import type { SettingsStoreState } from '../stores/StoreContracts';

/**
 * Sanitizes captured requests and infers structural schemas from JSON payloads.
 *
 * Responsibilities:
 * - Redact sensitive headers based on configured settings and known patterns.
 * - Infer SchemaNode trees from JSON request/response bodies.
 * - Merge multiple schemas into a single representative structure.
 */
export class SanitizerService {
  private static readonly SENSITIVE_HEADER_PATTERNS = [
    /authorization/i,
    /cookie/i,
    /password/i,
    /secret/i,
    /token/i,
    /api[_-]?key/i,
    /access[_-]?token/i,
    /refresh[_-]?token/i,
    /auth[_-]?token/i,
    /bearer/i,
    /x[_-]?csrf[_-]?token/i,
    /x[_-]?xsrf[_-]?token/i
  ];

  private static readonly FORMAT_REGEXES: Array<{ format: SchemaNode['format']; regex: RegExp }> = [
    { format: 'jwt', regex: /^[A-Za-z0-9-_]+\.[A-Za-z0-9-_]+\.[A-Za-z0-9-_]*$/ },
    { format: 'uuid', regex: /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i },
    { format: 'date-time', regex: /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(\.\d{3})?Z?$/ },
    { format: 'date-time', regex: /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(\.\d{3})?([+-]\d{2}:?\d{2})?$/ },
    { format: 'email', regex: /^[^@\s]+@[^@\s]+\.[^@\s]+$/ },
    { format: 'date', regex: /^\d{4}-\d{2}-\d{2}$/ }
  ];

  static sanitizeRequest(request: CapturedRequest, settings: SettingsStoreState): SanitizedRequest {
    const sanitizedRequestHeaders = SanitizerService.sanitizeHeaders(request.request.headers, settings);
    const sanitizedResponseHeaders = SanitizerService.sanitizeHeaders(request.response?.headers ?? {}, settings);
    
    let requestSchema: SchemaNode | undefined;
    let responseSchema: SchemaNode | undefined;

    const requestJson = SanitizerService.resolveJsonBody(request.request.body, request.request.mimeType, request.request.headers);
    if (requestJson) {
      requestSchema = SanitizerService.inferSchema(requestJson);
    }

    const responseJson = SanitizerService.resolveJsonBody(
      request.response?.body,
      request.response?.mimeType,
      request.response?.headers ?? {}
    );
    if (responseJson) {
      responseSchema = SanitizerService.inferSchema(responseJson);
    }

    return {
      requestSchema,
      responseSchema,
      sanitizedHeaders: { ...sanitizedRequestHeaders, ...sanitizedResponseHeaders },
      requestHeaders: sanitizedRequestHeaders,
      responseHeaders: sanitizedResponseHeaders
    };
  }

  /**
   * Merges multiple schema nodes into a single representative schema.
   *
   * Business rules (spec section 6.7):
   * - Property present in A but not in B -> kept with `isOptional: true`.
   * - Property present in B but not in A -> added with `isOptional: true`.
   * - Conflicting types -> `unknown`.
   * - Same rules applied recursively inside arrays/items (section 6.5).
   */
  static mergeSchemas(schemas: readonly SchemaNode[]): SchemaNode {
    if (schemas.length === 0) {
      return { type: 'unknown' };
    }

    let acc = schemas[0];
    for (let i = 1; i < schemas.length; i++) {
      acc = SanitizerService.mergeSchemaNodes(acc, schemas[i]);
    }
    return acc;
  }

  static mergeSanitizedRequests(schemas: readonly SanitizedRequest[]): SanitizedRequest {
    if (schemas.length === 0) {
      return { sanitizedHeaders: {} };
    }

    if (schemas.length === 1) {
      return schemas[0];
    }

    const requestSchemas = schemas
      .map(s => s.requestSchema)
      .filter((s): s is SchemaNode => s !== undefined);

    const responseSchemas = schemas
      .map(s => s.responseSchema)
      .filter((s): s is SchemaNode => s !== undefined);

    const mergedRequestSchema =
      requestSchemas.length > 0 ? SanitizerService.mergeSchemas(requestSchemas) : undefined;

    const mergedResponseSchema =
      responseSchemas.length > 0 ? SanitizerService.mergeSchemas(responseSchemas) : undefined;

    const mergedHeaders = schemas
      .map(s => s.sanitizedHeaders)
      .reduce((acc, headers) => ({ ...acc, ...headers }), {});

    const mergedRequestHeaders = schemas
      .map(s => s.requestHeaders ?? {})
      .reduce((acc, headers) => ({ ...acc, ...headers }), {});

    const mergedResponseHeaders = schemas
      .map(s => s.responseHeaders ?? {})
      .reduce((acc, headers) => ({ ...acc, ...headers }), {});

    return {
      requestSchema: mergedRequestSchema,
      responseSchema: mergedResponseSchema,
      sanitizedHeaders: mergedHeaders,
      requestHeaders: mergedRequestHeaders,
      responseHeaders: mergedResponseHeaders
    };
  }

  private static resolveJsonBody(
    body: string | null | undefined,
    mimeType: string | undefined,
    headers: Record<string, string>
  ): unknown | null {
    if (!body || body.trim().length === 0) {
      return null;
    }

    const effectiveMimeType = mimeType || SanitizerService.getContentTypeFromHeaders(headers) || '';

    if (effectiveMimeType && !effectiveMimeType.toLowerCase().includes('json')) {
      return null;
    }

    try {
      const parsed: unknown = JSON.parse(body);
      if (parsed === null || (typeof parsed !== 'object' && typeof parsed !== 'string')) {
        return null;
      }
      return parsed;
    } catch {
      return null;
    }
  }

  private static getContentTypeFromHeaders(headers: Record<string, string>): string | undefined {
    for (const [key, value] of Object.entries(headers)) {
      if (key.toLowerCase() === 'content-type') {
        return value;
      }
    }
    return undefined;
  }

  private static inferSchema(value: unknown, depth: number = 0): SchemaNode {
    if (depth > 50) {
      return { type: 'unknown' };
    }

    if (value === null) {
      return { type: 'null' };
    }

    if (typeof value === 'boolean') {
      return { type: 'boolean' };
    }

    if (typeof value === 'number') {
      return Number.isInteger(value) ? { type: 'integer' } : { type: 'number' };
    }

    if (typeof value === 'string') {
      return SanitizerService.inferStringSchema(value);
    }

    if (Array.isArray(value)) {
      return SanitizerService.inferArraySchema(value, depth);
    }

    if (typeof value === 'object') {
      return SanitizerService.inferObjectSchema(value as Record<string, unknown>, depth);
    }

    return { type: 'unknown' };
  }

  private static inferStringSchema(value: string): SchemaNode {
    for (const { format, regex } of SanitizerService.FORMAT_REGEXES) {
      if (regex.test(value)) {
        return { type: 'string', format };
      }
    }
    return { type: 'string' };
  }

  private static inferArraySchema(array: unknown[], depth: number): SchemaNode {
    if (array.length === 0) {
      return { type: 'array', items: { type: 'unknown' } };
    }

    const itemSchemas = array.map(item => SanitizerService.inferSchema(item, depth + 1));
    const mergedItems = SanitizerService.mergeSchemas(itemSchemas);

    return { type: 'array', items: mergedItems };
  }

  private static inferObjectSchema(obj: Record<string, unknown>, depth: number): SchemaNode {
    const properties: Record<string, SchemaNode> = {};

    for (const [key, value] of Object.entries(obj)) {
      properties[key] = SanitizerService.inferSchema(value, depth + 1);
    }

    return { type: 'object', properties };
  }

  private static mergeSchemaNodes(a: SchemaNode, b: SchemaNode): SchemaNode {
    const optional = Boolean(a.isOptional) || Boolean(b.isOptional);

    if (a.type !== b.type) {
      return { type: 'unknown', isOptional: optional || undefined };
    }

    if (a.type === 'object' && b.type === 'object') {
      const allKeys = new Set([...Object.keys(a.properties ?? {}), ...Object.keys(b.properties ?? {})]);
      const mergedProperties: Record<string, SchemaNode> = {};

      for (const key of allKeys) {
        const propA = a.properties?.[key];
        const propB = b.properties?.[key];

        if (propA && propB) {
          mergedProperties[key] = SanitizerService.mergeSchemaNodes(propA, propB);
        } else if (propA) {
          mergedProperties[key] = { ...propA, isOptional: true };
        } else if (propB) {
          mergedProperties[key] = { ...propB, isOptional: true };
        }
      }

      return { type: 'object', properties: mergedProperties, isOptional: optional || undefined };
    }

    if (a.type === 'array' && b.type === 'array') {
      const aItems = a.items ?? { type: 'unknown' };
      const bItems = b.items ?? { type: 'unknown' };
      return {
        type: 'array',
        items: SanitizerService.mergeSchemaNodes(aItems, bItems),
        isOptional: optional || undefined
      };
    }

    if (a.type === 'string' && b.type === 'string') {
      const format = a.format === b.format ? a.format : undefined;
      return { type: 'string', format, isOptional: optional || undefined };
    }

    return { ...a, isOptional: optional || undefined };
  }

  static sanitizeHeaders(headers: Record<string, string>, settings: SettingsStoreState): Record<string, string> {
    const sanitized: Record<string, string> = {};

    for (const [key, value] of Object.entries(headers)) {
      const lowerKey = key.toLowerCase();

      // Authorization header
      if (lowerKey === 'authorization') {
        if (settings.hideAuthorization) {
          sanitized[key] = 'Bearer <SANITIZED>';
        } else {
          sanitized[key] = value;
        }
        continue;
      }

      // Cookie headers
      if (lowerKey === 'cookie' || lowerKey === 'set-cookie') {
        if (settings.hideCookies) {
          sanitized[key] = '<SANITIZED>';
        } else {
          sanitized[key] = value;
        }
        continue;
      }

      // Other sensitive headers (only if not explicitly handled above)
      const isSensitive = SanitizerService.SENSITIVE_HEADER_PATTERNS.some(pattern => pattern.test(key));
      if (isSensitive) {
        sanitized[key] = '<SANITIZED>';
        continue;
      }

      sanitized[key] = value;
    }

    return sanitized;
  }
}

export const sanitizerService = new SanitizerService();