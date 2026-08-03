import { useMemo, useSyncExternalStore } from 'react';
import { useCaptureStore } from '../../core/stores/CaptureStore';
import { useWorkspaceStore } from '../../core/stores/WorkspaceStore';
import { useInspectorStore } from '../../core/stores/InspectorStore';
import type { CapturedRequest, WorkspaceItem, RequestId, WorkspaceItemId } from '../../core/models';

export function useCaptureStoreState() {
  const state = useSyncExternalStore(
    useCaptureStore.subscribe,
    () => useCaptureStore.getState(),
    () => useCaptureStore.getInitialState()
  );
  const requests = useMemo(
    () => state.requestIds.map((id) => state.requests[id]),
    [state]
  );

  return {
    requests,
    status: state.status,
    totalSize: state.totalSizeCaptured,
    requestCount: state.requestIds.length
  };
}

export function useWorkspaceStoreState() {
  const state = useSyncExternalStore(
    useWorkspaceStore.subscribe,
    () => useWorkspaceStore.getState(),
    () => useWorkspaceStore.getInitialState()
  );
  const items = useMemo(
    () => state.itemIds.map((id) => state.items[id]),
    [state]
  );

  return { items, itemIds: state.itemIds, isExporting: state.isExporting };
}

export function useRequestById(requestId: RequestId | null): CapturedRequest | undefined {
  return useSyncExternalStore(
    useCaptureStore.subscribe,
    () => requestId ? useCaptureStore.getState().requests[requestId] : undefined,
    () => undefined
  );
}

export function useWorkspaceItemById(itemId: WorkspaceItemId | null): WorkspaceItem | undefined {
  return useSyncExternalStore(
    useWorkspaceStore.subscribe,
    () => itemId ? useWorkspaceStore.getState().items[itemId] : undefined,
    () => undefined
  );
}

export function useInspectorStoreState() {
  const state = useSyncExternalStore(
    useInspectorStore.subscribe,
    () => useInspectorStore.getState(),
    () => useInspectorStore.getInitialState()
  );

  return {
    activeRequestId: state.activeRequestId,
    activeTab: state.activeTab,
    expandedSections: state.expandedSections,
    isOpen: state.isInspectorOpen
  };
}
