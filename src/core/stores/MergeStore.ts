import { create } from 'zustand';
import type { MergeResult, MergeStoreState } from './StoreContracts';

interface MergeStoreActions {
  openMerge: (result: MergeResult) => void;
  closeMerge: () => void;
}

const initialState: MergeStoreState = {
  isOpen: false,
  result: null
};

export const useMergeStore = create<MergeStoreState & MergeStoreActions>()(
  (set) => ({
    ...initialState,

    openMerge: (result: MergeResult) => {
      set({ isOpen: true, result });
    },

    closeMerge: () => {
      set(initialState);
    }
  })
);

export const isMergeOpen = (): boolean => {
  return useMergeStore.getState().isOpen;
};

export const getMergeResult = (): MergeResult | null => {
  return useMergeStore.getState().result;
};
