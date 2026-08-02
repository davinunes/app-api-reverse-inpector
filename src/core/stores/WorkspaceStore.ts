import { create } from 'zustand';
import type { WorkspaceStoreState } from './StoreContracts';
import type { WorkspaceItem, WorkspaceItemId } from '../models';
import { eventDispatcher } from '../events/EventDispatcher';

interface WorkspaceStoreActions {
  addItem: (item: WorkspaceItem) => void;
  removeItem: (itemId: WorkspaceItemId) => void;
  renameItem: (itemId: WorkspaceItemId, newTitle: string) => void;
  reorderItems: (newItemIds: readonly WorkspaceItemId[]) => void;
  clearWorkspace: () => void;
  setExporting: (isExporting: boolean) => void;
}

const initialState: WorkspaceStoreState = {
  items: {},
  itemIds: [],
  isExporting: false
};

export const useWorkspaceStore = create<WorkspaceStoreState & WorkspaceStoreActions>()(
  (set) => ({
    ...initialState,

    addItem: (item: WorkspaceItem) => {
      set((state) => {
        if (state.itemIds.includes(item.id)) {
          return state;
        }
        const newItems = { ...state.items, [item.id]: item };
        const newItemIds = [...state.itemIds, item.id];
        return { items: newItems, itemIds: newItemIds };
      });
      eventDispatcher.dispatch({ type: 'WorkspaceItemAdded', payload: { item } });
    },

    removeItem: (itemId: WorkspaceItemId) => {
      set((state) => {
        const newItems = { ...state.items };
        delete newItems[itemId];
        const newItemIds = state.itemIds.filter((id) => id !== itemId);
        return { items: newItems, itemIds: newItemIds };
      });
      eventDispatcher.dispatch({ type: 'WorkspaceItemRemoved', payload: { itemId } });
    },

    renameItem: (itemId: WorkspaceItemId, newTitle: string) => {
      set((state) => {
        const item = state.items[itemId];
        if (!item) return state;
        const newItems = { ...state.items, [itemId]: { ...item, title: newTitle } };
        return { items: newItems };
      });
      eventDispatcher.dispatch({ type: 'WorkspaceItemRenamed', payload: { itemId, newTitle } });
    },

    reorderItems: (newItemIds: readonly WorkspaceItemId[]) => {
      set({ itemIds: [...newItemIds] });
      eventDispatcher.dispatch({ type: 'WorkspaceReordered', payload: { newItemIds } });
    },

    clearWorkspace: () => {
      set(initialState);
      eventDispatcher.dispatch({ type: 'WorkspaceCleared' });
    },

    setExporting: (isExporting: boolean) => {
      set({ isExporting });
    }
  })
);

export const getWorkspaceItemById = (id: WorkspaceItemId): WorkspaceItem | undefined => {
  return useWorkspaceStore.getState().items[id];
};

export const getAllWorkspaceItems = (): WorkspaceItem[] => {
  const state = useWorkspaceStore.getState();
  return state.itemIds.map((id) => state.items[id]);
};

export const getWorkspaceItemIds = (): readonly WorkspaceItemId[] => {
  return useWorkspaceStore.getState().itemIds;
};

export const isExporting = (): boolean => {
  return useWorkspaceStore.getState().isExporting;
};