import type { SchemaNode } from '../models';

export function schemaNodeToOpenApi(node: SchemaNode | null | undefined): Record<string, unknown> {
  if (!node) return { type: 'object' };

  const result: Record<string, unknown> = { type: node.type };

  if (node.format) {
    result.format = node.format;
  }

  if (node.type === 'object' && node.properties) {
    const properties: Record<string, unknown> = {};
    const required: string[] = [];

    for (const [key, value] of Object.entries(node.properties)) {
      properties[key] = schemaNodeToOpenApi(value);
      if (!value.isOptional) {
        required.push(key);
      }
    }

    result.properties = properties;

    if (required.length > 0) {
      result.required = required;
    }
  }

  if (node.type === 'array' && node.items) {
    result.items = schemaNodeToOpenApi(node.items);
  }

  return result;
}
