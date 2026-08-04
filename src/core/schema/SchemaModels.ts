export type SchemaType =
  | 'string'
  | 'number'
  | 'integer'
  | 'boolean'
  | 'null'
  | 'object'
  | 'array'
  | 'raw'
  | 'unknown';

export interface SchemaNode {
  readonly type: SchemaType;
  readonly isOptional?: boolean;

  readonly value?: string | number | boolean;

  readonly properties?: Readonly<Record<string, SchemaNode>>;

  readonly items?: SchemaNode;

  readonly format?: 'uuid' | 'email' | 'date-time' | 'date' | 'jwt';
}

export interface SanitizedRequest {
  readonly requestSchema?: SchemaNode;
  readonly responseSchema?: SchemaNode;
  readonly sanitizedHeaders: Record<string, string>;
  readonly requestHeaders?: Record<string, string>;
  readonly responseHeaders?: Record<string, string>;
}