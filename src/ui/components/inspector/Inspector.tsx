import React, { useState, useCallback, useEffect } from 'react';
import { useInspectorStore, getActiveRequestId, getActiveTab, getExpandedSections, isInspectorOpen } from '../../../core/stores';
import { useRequestById } from '../../hooks/useStores';
import { InspectorService, type InspectorViewData } from '../../../core/services';
import { OverviewTab } from './OverviewTab';
import { RequestTab } from './RequestTab';
import { ResponseTab } from './ResponseTab';
import { SchemaTab } from './SchemaTab';
import { RawTab } from './RawTab';
import type { InspectorTab } from '../../../core/stores/StoreContracts';
import type { CapturedRequest } from '../../../core/models';
import type { SettingsStoreState } from '../../../core/stores/StoreContracts';

interface InspectorProps {
  onClose: () => void;
  style?: React.CSSProperties;
}

export const Inspector: React.FC<InspectorProps> = ({ onClose, style }) => {
  const activeRequestId = useInspectorStore(getActiveRequestId);
  const activeTab = useInspectorStore(getActiveTab);
  const expandedSections = useInspectorStore(getExpandedSections);
  const isOpen = useInspectorStore(isInspectorOpen);
  const request = useRequestById(activeRequestId);

  const [viewData, setViewData] = useState<InspectorViewData | null>(null);

  useEffect(() => {
    if (request) {
      // For now, we'll use a mock sanitizer service and settings
      // In the future, this will be connected to the actual sanitizer service
      const mockSanitizerService = {
        sanitizeRequest: (_req: CapturedRequest, _settings: SettingsStoreState) => ({
          requestSchema: undefined,
          responseSchema: undefined,
          sanitizedHeaders: {}
        })
      };
      const mockSettings: SettingsStoreState = {
        theme: 'system',
        autoGroupRequests: false,
        hideAuthorization: true,
        hideCookies: true,
        ignoredDomains: []
      };

      const data = InspectorService.generateInspectorView(request, mockSanitizerService, mockSettings);
      setViewData(data);
    } else {
      setViewData(null);
    }
  }, [request]);

  const handleToggleSection = useCallback((section: string, expanded: boolean) => {
    useInspectorStore.getState().setRequestSectionExpanded(section, expanded);
  }, []);

  const tabs: { id: InspectorTab; label: string; disabled?: boolean }[] = [
    { id: 'overview', label: 'Overview' },
    { id: 'request', label: 'Request' },
    { id: 'response', label: 'Response', disabled: !viewData?.response || viewData.response.status === 0 },
    { id: 'schema', label: 'Schema', disabled: !viewData?.schema },
    { id: 'raw', label: 'Raw' }
  ];

  if (!isOpen || !activeRequestId) {
    return null;
  }

  return (
    <div style={{ ...styles.container, ...style }}>
      <div style={styles.header}>
        <div style={styles.titleSection}>
          <h3 style={styles.title}>Inspector</h3>
          {request && (
            <span
              style={{
                ...styles.methodBadge,
                backgroundColor: getMethodColor(request.method)
              }}
            >
              {request.method}
            </span>
          )}
        </div>
        <button style={styles.closeButton} onClick={onClose} title="Fechar">
          ✕
        </button>
      </div>

      <div style={styles.tabs}>
        {tabs.map((tab) => (
          <button
            key={tab.id}
            style={{
              ...styles.tab,
              ...(activeTab === tab.id ? styles.activeTab : {}),
              opacity: tab.disabled ? 0.5 : 1
            }}
            onClick={() => !tab.disabled && useInspectorStore.getState().setActiveTab(tab.id)}
            disabled={tab.disabled}
          >
            {tab.label}
          </button>
        ))}
      </div>

      <div style={styles.content}>
        {activeTab === 'overview' && <OverviewTab data={viewData?.overview ?? null} />}
        {activeTab === 'request' && <RequestTab data={viewData?.request ?? null} expandedSections={expandedSections} onToggleSection={handleToggleSection} />}
        {activeTab === 'response' && <ResponseTab data={viewData?.response ?? null} expandedSections={expandedSections} onToggleSection={handleToggleSection} />}
        {activeTab === 'schema' && <SchemaTab schema={viewData?.schema ?? null} />}
        {activeTab === 'raw' && <RawTab request={viewData?.raw.request ?? null} />}
      </div>
    </div>
  );
};

function getMethodColor(method: string): string {
  const colors: Record<string, string> = {
    GET: '#1a73e8',
    POST: '#34a853',
    PUT: '#fbbc04',
    PATCH: '#f9ab00',
    DELETE: '#ea4335',
    OPTIONS: '#673ab7',
    HEAD: '#607d8b'
  };
  return colors[method] || '#607d8b';
}

const styles: Record<string, React.CSSProperties> = {
  container: {
    display: 'flex',
    flexDirection: 'column',
    height: '100%',
    backgroundColor: '#fff',
    borderLeft: '1px solid #e0e0e0',
    minWidth: 400,
    maxWidth: 600
  },
  header: {
    display: 'flex',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: '12px 16px',
    borderBottom: '1px solid #e0e0e0',
    backgroundColor: '#f8f9fa'
  },
  titleSection: {
    display: 'flex',
    alignItems: 'center',
    gap: '8px'
  },
  title: {
    margin: 0,
    fontSize: '14px',
    fontWeight: 600,
    color: '#333'
  },
  methodBadge: {
    display: 'inline-block',
    padding: '2px 8px',
    borderRadius: '3px',
    color: 'white',
    fontSize: '11px',
    fontWeight: 600,
    textTransform: 'uppercase'
  },
  closeButton: {
    padding: '4px 10px',
    backgroundColor: 'transparent',
    border: 'none',
    color: '#80868b',
    cursor: 'pointer',
    fontSize: '16px',
    borderRadius: '4px',
    transition: 'background-color 0.1s, color 0.1s'
  },
  tabs: {
    display: 'flex',
    borderBottom: '1px solid #e0e0e0',
    backgroundColor: '#fafafa',
    overflowX: 'auto'
  },
  tab: {
    padding: '10px 16px',
    border: 'none',
    backgroundColor: 'transparent',
    fontSize: '13px',
    fontWeight: 500,
    color: '#5f6368',
    cursor: 'pointer',
    borderBottom: '2px solid transparent',
    transition: 'color 0.1s, border-color 0.1s',
    whiteSpace: 'nowrap'
  },
  activeTab: {
    color: '#1a73e8',
    borderBottomColor: '#1a73e8'
  },
  content: {
    flex: 1,
    overflow: 'auto',
    minHeight: 0
  }
};