import { create } from 'zustand';
import type { InspectorStoreState, InspectorTab, RequestId } from './StoreContracts';
import { eventDispatcher } from '../events/EventDispatcher';

interface InspectorStoreActions {
  openInspector: (requestId: RequestId) => void;
  closeInspector: () => void;
  setActiveTab: (tab: InspectorTab) => void;
  setRequestSectionExpanded: (section: string, expanded: boolean) => void;
  setScrollPosition: (position: number) => void;
  setLocalFilter: (filter: string) => void;
  setViewMode: (mode: string) => void;
}

const initialState: InspectorStoreState = {
  activeRequestId: null,
  activeTab: 'overview',
  isInspectorOpen: false,
  expandedSections: {
    requestHeaders: true,
    requestQueryParams: true,
    requestPathParams: true,
    requestBody: true,
    responseHeaders: true,
    responseBody: true
  },
  scrollPosition: 0,
  localFilter: '',
  viewMode: 'formatted'
};

export const useInspectorStore = create<InspectorStoreState & InspectorStoreActions>()(
  (set) => ({
    ...initialState,

    openInspector: (requestId: RequestId) => {
      set({
        activeRequestId: requestId,
        isInspectorOpen: true,
        activeTab: 'overview',
        scrollPosition: 0,
        localFilter: ''
      });
      eventDispatcher.dispatch({ type: 'InspectorOpened', payload: { requestId } });
    },

    closeInspector: () => {
      set({
        activeRequestId: null,
        isInspectorOpen: false,
        activeTab: 'overview',
        scrollPosition: 0,
        localFilter: ''
      });
      eventDispatcher.dispatch({ type: 'InspectorClosed' });
    },

    setActiveTab: (tab: InspectorTab) => {
      set({ activeTab: tab, scrollPosition: 0 });
      eventDispatcher.dispatch({ type: 'InspectorTabChanged', payload: { tab } });
    },

    setRequestSectionExpanded: (section: string, expanded: boolean) => {
      set((state) => ({
        expandedSections: {
          ...state.expandedSections,
          [section]: expanded
        }
      }));
    },

    setScrollPosition: (position: number) => {
      set({ scrollPosition: position });
    },

    setLocalFilter: (filter: string) => {
      set({ localFilter: filter });
    },

    setViewMode: (mode: string) => {
      set({ viewMode: mode });
    }
  })
);

export const getActiveRequestId = (): RequestId | null => {
  return useInspectorStore.getState().activeRequestId;
};

export const getActiveTab = (): InspectorTab => {
  return useInspectorStore.getState().activeTab;
};

export const isInspectorOpen = (): boolean => {
  return useInspectorStore.getState().isInspectorOpen;
};

export const getExpandedSections = () => {
  return useInspectorStore.getState().expandedSections;
};

export const getScrollPosition = (): number => {
  return useInspectorStore.getState().scrollPosition;
};

export const getLocalFilter = (): string => {
  return useInspectorStore.getState().localFilter;
};

export const getViewMode = (): string => {
  return useInspectorStore.getState().viewMode;
};