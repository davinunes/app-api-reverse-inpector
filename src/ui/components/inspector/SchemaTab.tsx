import React from 'react';
import type { SchemaNode } from '../../../core/schema/SchemaModels';

interface SchemaTabProps {
  requestSchema: SchemaNode | null;
  responseSchema: SchemaNode | null;
  requestHeaders?: Record<string, string> | null;
  responseHeaders?: Record<string, string> | null;
}

export const SchemaTab: React.FC<SchemaTabProps> = ({
  requestSchema,
  responseSchema,
  requestHeaders,
  responseHeaders
}) => {
  const hasAnySchema = Boolean(requestSchema) || Boolean(responseSchema);

  const renderHeaders = (headers: Record<string, string> | null | undefined) => {
    const entries = Object.entries(headers ?? {});
    if (entries.length === 0) return null;
    return (
      <div style={styles.headersContainer}>
        {entries.map(([key, value]) => (
          <div key={key} style={styles.headerRow}>
            <span style={styles.headerKey}>{key}:</span>
            <span style={styles.headerValue}>{value}</span>
          </div>
        ))}
      </div>
    );
  };

  const renderNode = (node: SchemaNode, depth: number = 0, key: string = '', isRoot: boolean = false): React.ReactNode => {
    const indent = depth * 20;
    const isObject = node.type === 'object' && node.properties;
    const isArray = node.type === 'array' && node.items;

    const formatType = () => {
      let typeStr = node.type;
      if (node.format) typeStr += ` (${node.format})`;
      return typeStr;
    };

    const renderKey = () =>
      isRoot || key === '' ? null : (
        <span style={styles.key}>{key}{node.isOptional ? '?' : ''}:</span>
      );

    const renderValue = (n: SchemaNode) =>
      n.value !== undefined ? (
        <span style={styles.value}>
          {' = '}
          {typeof n.value === 'string' ? `"${n.value}"` : String(n.value)}
        </span>
      ) : null;

    if (isObject) {
      const keys = Object.keys(node.properties!);
      if (keys.length === 0) {
        return (
          <div key={key} style={{ ...styles.node, paddingLeft: indent }}>
            {renderKey()}
            <span style={{ ...styles.type, color: '#4ec9b0' }}>{formatType()}</span>
            {renderValue(node)}
            <span style={styles.brace}> {'{'}</span>
          </div>
        );
      }
      return (
        <div key={key} style={{ paddingLeft: indent }}>
          <div style={styles.objectHeader}>
            {renderKey()}
            <span style={{ ...styles.type, color: '#4ec9b0' }}>{formatType()}</span>
            {renderValue(node)}
            <span style={styles.brace}> {'{'}</span>
          </div>
          {keys.map((k) => renderNode(node.properties![k], depth + 1, k))}
          <div style={{ ...styles.node, paddingLeft: indent }}>
            <span style={styles.brace}>{'}'}</span>
          </div>
        </div>
      );
    }

    if (isArray) {
      return (
        <div key={key} style={{ paddingLeft: indent }}>
          <div style={styles.objectHeader}>
            {renderKey()}
            <span style={{ ...styles.type, color: '#4ec9b0' }}>{formatType()}</span>
            {renderValue(node)}
            <span style={styles.brace}>{'['}</span>
          </div>
          {renderNode(node.items!, depth + 1, 'item')}
          <div style={{ ...styles.node, paddingLeft: indent }}>
            <span style={styles.brace}>{']'}</span>
          </div>
        </div>
      );
    }

    // Primitive types
    let color = '#ce9178';
    if (node.type === 'string') color = '#ce9178';
    else if (node.type === 'number' || node.type === 'integer') color = '#b5cea8';
    else if (node.type === 'boolean') color = '#4fc1ff';
    else if (node.type === 'null') color = '#808080';
    else if (node.type === 'raw') color = '#e5c07b';

    return (
      <div key={key} style={{ ...styles.node, paddingLeft: indent }}>
        {renderKey()}
        <span style={{ ...styles.type, color }}>{formatType()}</span>
        {renderValue(node)}
      </div>
    );
  };

  const renderSchemaSection = (
    title: string,
    schema: SchemaNode | null,
    emptyMessage: string,
    headers?: Record<string, string> | null
  ) => {
    const hasHeaders = headers ? Object.keys(headers).length > 0 : false;
    return (
      <div style={styles.section}>
        <div style={styles.sectionHeader}>
          <span style={styles.sectionTitle}>{title}</span>
          {!schema && !hasHeaders && <span style={styles.emptyBadge}>Sem dados</span>}
        </div>
        <div style={styles.sectionContent}>
          {schema ? (
            <div style={styles.schemaContainer}>{renderNode(schema, 0, '', true)}</div>
          ) : hasHeaders ? (
            <>
              <div style={styles.headersTitle}>Headers</div>
              {renderHeaders(headers)}
            </>
          ) : (
            <div style={styles.emptyContent}>{emptyMessage}</div>
          )}
        </div>
      </div>
    );
  };

  const hasAnyHeaders =
    (requestHeaders && Object.keys(requestHeaders).length > 0) ||
    (responseHeaders && Object.keys(responseHeaders).length > 0);

  if (!hasAnySchema && !hasAnyHeaders) {
    return (
      <div style={styles.empty}>
        <p>Schema não disponível para esta requisição</p>
        <p style={styles.hint}>O schema é gerado automaticamente a partir dos corpos JSON de request e response</p>
      </div>
    );
  }

  return (
    <div style={styles.container}>
      {renderSchemaSection(
        'Request',
        requestSchema,
        'Sem dados de requisição',
        requestHeaders
      )}
      {renderSchemaSection(
        'Response',
        responseSchema,
        'Sem resposta capturada',
        responseHeaders
      )}
    </div>
  );
};

const styles: Record<string, React.CSSProperties> = {
  container: {
    padding: '16px',
    overflow: 'auto',
    height: '100%'
  },
  empty: {
    display: 'flex',
    flexDirection: 'column',
    alignItems: 'center',
    justifyContent: 'center',
    height: '100%',
    color: '#80868b',
    gap: '8px',
    textAlign: 'center',
    padding: '20px'
  },
  hint: {
    fontSize: '13px',
    color: '#a0a0a0'
  },
  section: {
    marginBottom: '16px',
    border: '1px solid #e0e0e0',
    borderRadius: '8px',
    backgroundColor: '#fff',
    overflow: 'hidden'
  },
  sectionHeader: {
    display: 'flex',
    alignItems: 'center',
    gap: '8px',
    padding: '12px 16px',
    backgroundColor: '#f8f9fa',
    borderBottom: '1px solid #e0e0e0'
  },
  sectionTitle: {
    flex: 1,
    fontSize: '13px',
    fontWeight: 600,
    color: '#333'
  },
  emptyBadge: {
    fontSize: '11px',
    color: '#80868b',
    padding: '2px 6px',
    backgroundColor: '#f1f3f4',
    borderRadius: '10px'
  },
  sectionContent: {
    padding: '16px'
  },
  emptyContent: {
    padding: '24px',
    textAlign: 'center',
    color: '#80868b',
    fontStyle: 'italic'
  },
  schemaContainer: {
    backgroundColor: '#1e1e1e',
    color: '#d4d4d4',
    borderRadius: '8px',
    padding: '16px',
    overflow: 'auto',
    fontFamily: '"Monaco", "Menlo", "Ubuntu Mono", monospace',
    fontSize: '13px',
    lineHeight: '1.6'
  },
  headersContainer: {
    backgroundColor: '#1e1e1e',
    color: '#d4d4d4',
    borderRadius: '8px',
    padding: '12px 16px',
    fontFamily: '"Monaco", "Menlo", "Ubuntu Mono", monospace',
    fontSize: '12px',
    display: 'flex',
    flexDirection: 'column',
    gap: '4px'
  },
  headersTitle: {
    fontSize: '12px',
    fontWeight: 600,
    color: '#80868b',
    marginBottom: '8px'
  },
  headerRow: {
    display: 'flex',
    gap: '8px',
    wordBreak: 'break-all'
  },
  headerKey: {
    color: '#9cdcfe',
    whiteSpace: 'nowrap'
  },
  headerValue: {
    color: '#ce9178',
    wordBreak: 'break-all'
  },
  node: {
    display: 'flex',
    alignItems: 'center',
    gap: '4px'
  },
  objectHeader: {
    display: 'flex',
    alignItems: 'center',
    gap: '4px'
  },
  key: {
    color: '#9cdcfe',
    whiteSpace: 'pre'
  },
  type: {
    fontStyle: 'italic'
  },
  value: {
    color: '#6a9955',
    whiteSpace: 'pre',
    wordBreak: 'break-all'
  },
  brace: {
    color: '#d4d4d4'
  }
};
