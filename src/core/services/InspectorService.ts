import type { CapturedRequest } from '../models';
import type { SchemaNode, SanitizedRequest } from '../schema/SchemaModels';
import type { SettingsStoreState } from '../stores/StoreContracts';
import { SanitizerService } from '../sanitizer/SanitizerService';

export interface OverviewData {
  method: string;
  url: string;
  status: number | null;
  statusText: string;
  duration: number | null;
  mimeType: string | null;
  requestSize: number;
  responseSize: number;
  timestamp: string;
  headers: Record<string, string>;
}

export interface RequestViewData {
  headers: Record<string, string>;
  queryParameters: Array<{ name: string; value: string }>;
  pathParameters: Array<{ name: string; value: string }>;
  body: string | null;
  bodyFormatted: string | null;
  mimeType: string | null;
}

export interface ResponseViewData {
  status: number;
  statusText: string;
  headers: Record<string, string>;
  body: string | null;
  bodyFormatted: string | null;
  mimeType: string | null;
}

export interface InspectorViewData {
  overview: OverviewData;
  request: RequestViewData;
  response: ResponseViewData;
  requestSchema: SchemaNode | null;
  responseSchema: SchemaNode | null;
  raw: {
    request: CapturedRequest;
  };
}

export interface SchemaViewData {
  requestSchema: SchemaNode | null;
  responseSchema: SchemaNode | null;
}

/**
 * Builds read-only view models used by the Inspector UI.
 *
 * Responsibilities:
 * - Derive overview, request, response and schema representations from a
 *   captured request.
 * - Extract path parameters and format JSON bodies for display.
 */
export class InspectorService {
  static generateOverview(request: CapturedRequest): OverviewData {
    return {
      method: request.method,
      url: request.url,
      status: request.response?.status ?? null,
      statusText: request.response?.statusText ?? '',
      duration: request.timing.duration ?? null,
      mimeType: request.response?.mimeType ?? request.request.mimeType ?? null,
      requestSize: request.request.size,
      responseSize: request.response?.size ?? 0,
      timestamp: new Date(request.timing.startTime).toISOString(),
      headers: request.request.headers
    };
  }

  static generateRequestView(request: CapturedRequest): RequestViewData {
    const queryParams = request.request.queryParameters ?? [];
    const pathParams = this.extractPathParameters(request.url);

    let bodyFormatted: string | null = null;
    if (request.request.body && request.request.mimeType?.includes('json')) {
      try {
        bodyFormatted = JSON.stringify(JSON.parse(request.request.body), null, 2);
      } catch {
bodyFormatted = request.request.body ?? null;
      }
    } else {
      bodyFormatted = request.request.body ?? null;
    }

    return {
      headers: request.request.headers,
      queryParameters: queryParams,
      pathParameters: pathParams,
      body: request.request.body ?? null,
      bodyFormatted,
      mimeType: request.request.mimeType ?? null
    };
  }

  static generateResponseView(request: CapturedRequest): ResponseViewData {
    if (!request.response) {
      return {
        status: 0,
        statusText: 'No response',
        headers: {},
        body: null,
        bodyFormatted: null,
        mimeType: null
      };
    }

    let bodyFormatted: string | null = null;
    if (request.response.body && request.response.mimeType?.includes('json')) {
      try {
        bodyFormatted = JSON.stringify(JSON.parse(request.response.body), null, 2);
      } catch {
bodyFormatted = request.response.body ?? null;
      }
    } else {
      bodyFormatted = request.response.body ?? null;
    }

    return {
      status: request.response.status,
      statusText: request.response.statusText,
      headers: request.response.headers,
      body: request.response.body ?? null,
      bodyFormatted,
      mimeType: request.response.mimeType ?? null
    };
  }

  static generateSchema(request: CapturedRequest, sanitizerService: {
    sanitizeRequest: (request: CapturedRequest, settings: SettingsStoreState) => SanitizedRequest;
  }, settings: SettingsStoreState): SchemaViewData {
    try {
      const sanitized = sanitizerService.sanitizeRequest(request, settings);
      return {
        requestSchema: this.buildRequestSkeleton(request, sanitized.requestSchema, settings),
        responseSchema: this.buildResponseSkeleton(request, sanitized.responseSchema, settings)
      };
    } catch {
      return { requestSchema: null, responseSchema: null };
    }
  }

  private static buildRequestSkeleton(
    request: CapturedRequest,
    bodySchema: SchemaNode | undefined,
    settings: SettingsStoreState
  ): SchemaNode {
    const sanitizedHeaders = SanitizerService.sanitizeHeaders(request.request.headers, settings);

    const properties: Record<string, SchemaNode> = {
      method: { type: 'string', value: request.method },
      url: { type: 'string', value: request.url },
      headers: { type: 'object', properties: this.headersToSchemaNode(sanitizedHeaders) }
    };

    if (request.request.queryParameters && request.request.queryParameters.length > 0) {
      properties.queryParameters = {
        type: 'array',
        items: {
          type: 'object',
          properties: {
            name: { type: 'string', value: request.request.queryParameters[0].name },
            value: { type: 'string', value: request.request.queryParameters[0].value }
          }
        }
      };
    }

    properties.body = this.bodyToSchemaNode(request.request.body, bodySchema);

    return { type: 'object', properties };
  }

  private static buildResponseSkeleton(
    request: CapturedRequest,
    bodySchema: SchemaNode | undefined,
    settings: SettingsStoreState
  ): SchemaNode | null {
    if (!request.response) {
      return null;
    }

    const sanitizedHeaders = SanitizerService.sanitizeHeaders(request.response.headers, settings);

    return {
      type: 'object',
      properties: {
        status: { type: 'integer', value: request.response.status },
        headers: { type: 'object', properties: this.headersToSchemaNode(sanitizedHeaders) },
        body: this.bodyToSchemaNode(request.response.body, bodySchema)
      }
    };
  }

  private static bodyToSchemaNode(body: string | null | undefined, inferred: SchemaNode | undefined): SchemaNode {
    if (inferred) {
      return inferred;
    }
    if (!body || body.trim().length === 0) {
      return { type: 'null' };
    }
    return { type: 'raw' };
  }

  private static headersToSchemaNode(headers: Record<string, string>): Record<string, SchemaNode> {
    const properties: Record<string, SchemaNode> = {};
    for (const [key, value] of Object.entries(headers)) {
      properties[key] = { type: 'string', value };
    }
    return properties;
  }

  static generateInspectorView(
    request: CapturedRequest,
    sanitizerService: {
      sanitizeRequest: (request: CapturedRequest, settings: SettingsStoreState) => SanitizedRequest;
    },
    settings: SettingsStoreState
  ): InspectorViewData {
    const schema = this.generateSchema(request, sanitizerService, settings);
    return {
      overview: this.generateOverview(request),
      request: this.generateRequestView(request),
      response: this.generateResponseView(request),
      requestSchema: schema.requestSchema,
      responseSchema: schema.responseSchema,
      raw: { request }
    };
  }

  private static extractPathParameters(url: string): Array<{ name: string; value: string }> {
    try {
      const urlObj = new URL(url);
      const pathParts = urlObj.pathname.split('/').filter(Boolean);
      const params: Array<{ name: string; value: string }> = [];

      // This is a simplified extraction - in reality you'd need the route pattern
      // For now, we'll identify numeric IDs and UUIDs in the path
      pathParts.forEach((part, index) => {
        if (/^\d+$/.test(part)) {
          params.push({ name: `param${index}`, value: part });
        } else if (/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(part)) {
          params.push({ name: `id${index}`, value: part });
        }
      });

      return params;
    } catch {
      return [];
    }
  }
}

export const inspectorService = new InspectorService();