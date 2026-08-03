import type { SchemaNode } from '../models';

export function schemaNodeToMarkdown(node: SchemaNode | null | undefined): string {
  const lines: string[] = [];

  const render = (n: SchemaNode | null | undefined, key: string | null, depth: number): void => {
    const pad = '  '.repeat(depth);
    const optional = n?.isOptional ? '?' : '';
    const label = key === null ? '' : `${key}${optional}: `;

    if (!n) {
      lines.push(`${pad}${label}unknown`);
      return;
    }

    if (n.type === 'object') {
      lines.push(`${pad}${label}object {`);
      for (const [childKey, childNode] of Object.entries(n.properties ?? {})) {
        render(childNode, childKey, depth + 1);
      }
      lines.push(`${pad}}`);
      return;
    }

    if (n.type === 'array') {
      lines.push(`${pad}${label}array [`);
      render(n.items ?? { type: 'unknown' }, 'item', depth + 1);
      lines.push(`${pad}]`);
      return;
    }

    lines.push(`${pad}${label}${n.type}${n.format ? ` (${n.format})` : ''}`);
  };

  render(node, null, 0);
  return lines.join('\n');
}
