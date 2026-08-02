import { useSyncExternalStore } from 'react';
import { useCaptureStore, getAllRequests, getCaptureStatus, getTotalSizeCaptured } from '../../core/stores/CaptureStore';
import { useWorkspaceStore, getAllWorkspaceItems, getWorkspaceItemIds } from '../../core/stores/WorkspaceStore';
import { useInspectorStore, getActiveRequestId, getActiveTab, getExpandedSections, isInspectorOpen } from '../../core/stores/InspectorStore';
import type { CapturedRequest, WorkspaceItem, RequestId, WorkspaceItemId } from '../../core/models';

export function useCaptureStoreState() {
  const requests = useSyncExternalStore(
    useCaptureStore.subscribe,
    () => getAllRequests(),
    () => []
  );
  const status = useSyncExternalStore(
    useCaptureStore.subscribe,
    () => getCaptureStatus(),
    () => 'idle'
  );
  const totalSize = useSyncExternalStore(
    useCaptureStore.subscribe,
    () => getTotalSizeCaptured(),
    () => 0
  );
  const requestCount = useSyncExternalStore(
    useCaptureStore.subscribe,
    () => useCaptureStore.getState().requestIds.length,
    () => 0
  );

  return { requests, status, totalSize, requestCount };
}

export function useWorkspaceStoreState() {
  const items = useSyncExternalStore(
    useWorkspaceStore.subscribe,
    () => getAllWorkspaceItems(),
    () => []
  );
  const itemIds = useSyncExternalStore(
    useWorkspaceStore.subscribe,
    () => getWorkspaceItemIds(),
    () => []
  );
  const isExporting = useSyncExternalStore(
    useWorkspaceStore.subscribe,
    () => useWorkspaceStore.getState().isExporting,
    () => false
  );

  return { items, itemIds, isExporting };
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
  const activeRequestId = useSyncExternalStore(
    useInspectorStore.subscribe,
    () => getActiveRequestId(),
    () => null
  );
  const activeTab = useSyncExternalStore(
    useInspectorStore.subscribe,
    () => getActiveTab(),
    () => 'overview'
  );
  const expandedSections = useSyncExternalStore(
    useInspectorStore.subscribe,
    () => getExpandedSections(),
    () => ({})
  );
  const isOpen = useSyncExternalStore(
    useInspectorStore.subscribe,
    () => isInspectorOpen(),
    () => false
  );

  return { activeRequestId, activeTab, expandedSections, isOpen };
}