import React, { useState } from 'react';
import { useMergeStore, isMergeOpen, getMergeResult } from '../../core/stores';
import { sendCommand } from '../../core/commands/CommandBus';
import { getMethodColor } from '../../core/utils/format';
import { SchemaTab } from './inspector/SchemaTab';
import type { MergeEndpointGroup } from '../../core/stores/StoreContracts';

type MergeExportFormat = 'markdown' | 'json' | 'openapi' | 'curl';

export const MergeView: React.FC = () => {
  const isOpen = useMergeStore(isMergeOpen);
  const result = useMergeStore(getMergeResult);
  const [selectedKey, setSelectedKey] = useState<string | null>(null);
  const [exportFormat, setExportFormat] = useState<MergeExportFormat>('markdown');

  if (!isOpen || !result) {
    return null;
  }

  const handleExport = () => {
    sendCommand({ type: 'ExportMerge', payload: { format: exportFormat } });
  };

  const selectedGroup: MergeEndpointGroup | undefined = selectedKey
    ? result.groups.find((g) => `${g.method} ${g.path}` === selectedKey)
    : undefined;

  return (
    <div style={styles.overlay} onClick={() => useMergeStore.getState().closeMerge()}>
      <div style={styles.modal} onClick={(e) => e.stopPropagation()}>
        <div style={styles.header}>
          <h3 style={styles.title}>Merge do Workspace</h3>
          <span style={styles.badge}>
            {result.itemCount} requisição(ões) • {result.groupCount} endpoint(s)
          </span>
          <select
            style={styles.exportSelect}
            value={exportFormat}
            onChange={(e) => setExportFormat(e.target.value as MergeExportFormat)}
            title="Formato da exportação do merge"
          >
            <option value="markdown">Markdown</option>
            <option value="json">JSON</option>
            <option value="openapi">OpenAPI</option>
            <option value="curl">cURL</option>
          </select>
          <button style={styles.exportButton} onClick={handleExport} title="Exportar merge">
            ⬇ Exportar
          </button>
          <button
            style={styles.closeButton}
            onClick={() => useMergeStore.getState().closeMerge()}
            title="Fechar"
          >
            ✕
          </button>
        </div>
        <div style={styles.body}>
          {result.groups.length === 0 ? (
            <div style={styles.empty}>
              Nenhuma requisição no workspace para mesclar.
            </div>
          ) : (
            <>
              <div style={styles.sidebar}>
                <div style={styles.sidebarTitle}>Endpoints mesclados</div>
                {result.groups.map((group) => {
                  const key = `${group.method} ${group.path}`;
                  const isSelected = selectedKey === key;
                  return (
                    <div
                      key={key}
                      style={{
                        ...styles.sidebarItem,
                        ...(isSelected ? styles.sidebarItemSelected : {})
                      }}
                      onClick={() => setSelectedKey(key)}
                    >
                      <span
                        style={{
                          ...styles.methodBadge,
                          backgroundColor: getMethodColor(group.method)
                        }}
                      >
                        {group.method}
                      </span>
                      <span style={styles.sidebarItemLabel}>
                        #{group.call_order ?? '-'} {group.path}
                      </span>
                      <span style={styles.groupCount}>{group.itemCount}</span>
                    </div>
                  );
                })}
              </div>
              <div style={styles.detailPane}>
                {selectedGroup ? (
                  <>
                    <div style={styles.detailHeader}>
                      <span
                        style={{
                          ...styles.methodBadge,
                          backgroundColor: getMethodColor(selectedGroup.method)
                        }}
                      >
                        {selectedGroup.method}
                      </span>
                      <span style={styles.detailPath}>{selectedGroup.path}</span>
                      <span style={styles.detailMeta}>
                        {selectedGroup.itemCount} requisição(ões)
                      </span>
                    </div>
                    <div style={styles.detailBody}>
                      <SchemaTab
                        requestSchema={selectedGroup.requestSchema}
                        responseSchema={selectedGroup.responseSchema}
                        requestHeaders={selectedGroup.requestHeaders}
                        responseHeaders={selectedGroup.responseHeaders}
                      />
                    </div>
                  </>
                ) : (
                  <div style={styles.detailPlaceholder}>
                    Selecione um endpoint para ver o schema mesclado.
                  </div>
                )}
              </div>
            </>
          )}
        </div>
      </div>
    </div>
  );
};

const styles: Record<string, React.CSSProperties> = {
  overlay: {
    position: 'fixed',
    inset: 0,
    backgroundColor: 'rgba(0, 0, 0, 0.45)',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    zIndex: 1000,
    padding: '24px'
  },
  modal: {
    display: 'flex',
    flexDirection: 'column',
    backgroundColor: '#fff',
    borderRadius: '8px',
    boxShadow: '0 8px 32px rgba(0,0,0,0.25)',
    width: '960px',
    maxWidth: '100%',
    height: '85vh',
    maxHeight: '100%',
    overflow: 'hidden'
  },
  header: {
    display: 'flex',
    alignItems: 'center',
    gap: '12px',
    padding: '12px 16px',
    borderBottom: '1px solid #e0e0e0',
    backgroundColor: '#f8f9fa'
  },
  title: {
    flex: 1,
    margin: 0,
    fontSize: '14px',
    fontWeight: 600,
    color: '#333'
  },
  badge: {
    fontSize: '11px',
    color: '#5f6368',
    padding: '2px 8px',
    backgroundColor: '#e8f0fe',
    borderRadius: '10px',
    whiteSpace: 'nowrap'
  },
  exportSelect: {
    padding: '4px 8px',
    backgroundColor: '#fff',
    color: '#333',
    border: '1px solid #dadce0',
    borderRadius: '4px',
    fontSize: '12px',
    cursor: 'pointer'
  },
  exportButton: {
    padding: '4px 12px',
    backgroundColor: '#1a73e8',
    color: 'white',
    border: 'none',
    borderRadius: '4px',
    cursor: 'pointer',
    fontWeight: 500,
    fontSize: '12px'
  },
  closeButton: {
    padding: '4px 10px',
    backgroundColor: 'transparent',
    border: 'none',
    color: '#80868b',
    cursor: 'pointer',
    fontSize: '16px',
    borderRadius: '4px'
  },
  body: {
    flex: 1,
    overflow: 'hidden',
    minHeight: 0,
    display: 'flex'
  },
  empty: {
    flex: 1,
    padding: '24px',
    textAlign: 'center',
    color: '#80868b',
    fontStyle: 'italic'
  },
  sidebar: {
    width: '340px',
    minWidth: '340px',
    overflow: 'auto',
    borderRight: '1px solid #e0e0e0',
    backgroundColor: '#fafafa',
    display: 'flex',
    flexDirection: 'column',
    gap: '4px',
    padding: '8px'
  },
  sidebarTitle: {
    fontSize: '11px',
    fontWeight: 600,
    textTransform: 'uppercase',
    color: '#80868b',
    letterSpacing: '0.5px',
    padding: '4px 6px 6px'
  },
  sidebarItem: {
    display: 'flex',
    alignItems: 'center',
    gap: '6px',
    padding: '8px 10px',
    border: '1px solid #e0e0e0',
    borderRadius: '6px',
    backgroundColor: '#fff',
    cursor: 'pointer',
    userSelect: 'none'
  },
  sidebarItemSelected: {
    backgroundColor: '#e8f0fe',
    borderColor: '#1a73e8',
    boxShadow: '0 0 0 1px #1a73e8'
  },
  sidebarItemLabel: {
    flex: 1,
    fontSize: '12px',
    fontWeight: 600,
    color: '#333',
    fontFamily: 'monospace',
    whiteSpace: 'nowrap',
    overflow: 'hidden',
    textOverflow: 'ellipsis'
  },
  methodBadge: {
    display: 'inline-block',
    padding: '2px 8px',
    borderRadius: '3px',
    color: 'white',
    fontSize: '11px',
    fontWeight: 600,
    textTransform: 'uppercase',
    whiteSpace: 'nowrap'
  },
  groupCount: {
    fontSize: '11px',
    color: '#5f6368',
    padding: '1px 8px',
    backgroundColor: '#e8f0fe',
    borderRadius: '10px',
    whiteSpace: 'nowrap'
  },
  detailPane: {
    flex: 1,
    minWidth: 0,
    display: 'flex',
    flexDirection: 'column',
    minHeight: 0
  },
  detailHeader: {
    display: 'flex',
    alignItems: 'center',
    gap: '10px',
    padding: '12px 16px',
    borderBottom: '1px solid #e0e0e0',
    backgroundColor: '#fff'
  },
  detailPath: {
    flex: 1,
    fontSize: '14px',
    fontWeight: 600,
    color: '#333',
    fontFamily: 'monospace',
    whiteSpace: 'nowrap',
    overflow: 'hidden',
    textOverflow: 'ellipsis'
  },
  detailMeta: {
    fontSize: '11px',
    color: '#5f6368'
  },
  detailBody: {
    flex: 1,
    overflow: 'auto',
    minHeight: 0,
    padding: '16px'
  },
  detailPlaceholder: {
    flex: 1,
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    color: '#80868b',
    fontStyle: 'italic'
  }
};
