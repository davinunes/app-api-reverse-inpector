import React from 'react';
import type { SchemaNode } from '../../../core/schema/SchemaModels';

interface SchemaTabProps {
  schema: SchemaNode | null;
}

export const SchemaTab: React.FC<SchemaTabProps> = ({ schema }) => {
  if (!schema) {
    return (
      <div style={styles.empty}>
        <p>Schema não disponível para esta requisição</p>
        <p style={styles.hint}>O schema será gerado automaticamente a partir do corpo da resposta JSON</p>
      </div>
    );
  }

  const renderNode = (node: SchemaNode, depth: number = 0, key: string = 'root'): React.ReactNode => {
    const indent = depth * 20;
    const isObject = node.type === 'object' && node.properties;
    const isArray = node.type === 'array' && node.items;

    const formatType = () => {
      let typeStr = node.type;
      if (node.format) typeStr += ` (${node.format})`;
      if (node.isOptional) typeStr += '?';
      return typeStr;
    };

    if (isObject) {
      const keys = Object.keys(node.properties!);
      if (keys.length === 0) {
        return (
          <div key={key} style={{ ...styles.node, paddingLeft: indent }}>
            <span style={styles.key}>{key}:</span>
            <span style={{ ...styles.type, color: '#4ec9b0' }}>{formatType()}</span>
            <span style={styles.brace}> {'{'}</span>
          </div>
        );
      }
      return (
        <div key={key} style={{ paddingLeft: indent }}>
          <div style={styles.objectHeader}>
            <span style={styles.key}>{key}:</span>
            <span style={{ ...styles.type, color: '#4ec9b0' }}>{formatType()}</span>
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
            <span style={styles.key}>{key}:</span>
            <span style={{ ...styles.type, color: '#4ec9b0' }}>{formatType()}</span>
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

    return (
      <div key={key} style={{ ...styles.node, paddingLeft: indent }}>
        <span style={styles.key}>{key}:</span>
        <span style={{ ...styles.type, color }}>{formatType()}</span>
      </div>
    );
  };

  return (
    <div style={styles.container}>
      <div style={styles.schemaContainer}>
        {renderNode(schema)}
      </div>
    </div>
  );
};

const styles: Record<string, React.CSSProperties> = {
  container: {
    padding: '16px',
    overflow: 'auto',
    height: '100%',
    fontFamily: '"Monaco", "Menlo", "Ubuntu Mono", monospace',
    fontSize: '13px',
    lineHeight: '1.6'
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
  schemaContainer: {
    backgroundColor: '#1e1e1e',
    color: '#d4d4d4',
    borderRadius: '8px',
    padding: '16px',
    overflow: 'auto'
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
  brace: {
    color: '#d4d4d4'
  }
};