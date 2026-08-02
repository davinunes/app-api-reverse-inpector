import { create } from 'zustand';
import type { CaptureStoreState, CaptureStatus } from './StoreContracts';
import type { CapturedRequest, RequestId } from '../models';
import { eventDispatcher } from '../events/EventDispatcher';

interface CaptureStoreActions {
  setStatus: (status: CaptureStatus) => void;
  addRequest: (request: CapturedRequest) => void;
  updateRequest: (request: CapturedRequest) => void;
  clearSession: () => void;
}

/** Maximum number of captured requests kept in memory. Oldest requests are pruned (FIFO). */
export const MAX_CAPTURED_REQUESTS = 1000;

const initialState: CaptureStoreState = {
  status: 'idle',
  requests: {},
  requestIds: [],
  totalSizeCaptured: 0
};

export const useCaptureStore = create<CaptureStoreState & CaptureStoreActions>()(
  (set) => ({
    ...initialState,

    setStatus: (status: CaptureStatus) => {
      set({ status });
      if (status === 'capturing') {
        eventDispatcher.dispatch({ type: 'CaptureStarted' });
      } else if (status === 'stopped') {
        eventDispatcher.dispatch({ type: 'CaptureStopped' });
      } else if (status === 'paused') {
        eventDispatcher.dispatch({ type: 'CapturePaused' });
      }
    },

    addRequest: (request: CapturedRequest) => {
      set((state) => {
        const newRequests = { ...state.requests, [request.id]: request };
        const newRequestIds = [...state.requestIds, request.id];
        let newTotalSize = state.totalSizeCaptured + request.request.size + (request.response?.size ?? 0);

        if (newRequestIds.length > MAX_CAPTURED_REQUESTS) {
          const overflowCount = newRequestIds.length - MAX_CAPTURED_REQUESTS;
          const evictedIds = newRequestIds.splice(0, overflowCount);
          for (const id of evictedIds) {
            const evicted = newRequests[id];
            if (evicted) {
              newTotalSize -= evicted.request.size + (evicted.response?.size ?? 0);
            }
            delete newRequests[id];
          }
        }

        return {
          requests: newRequests,
          requestIds: newRequestIds,
          totalSizeCaptured: newTotalSize
        };
      });
      eventDispatcher.dispatch({ type: 'RequestCaptured', payload: { request } });
    },

    updateRequest: (request: CapturedRequest) => {
      set((state) => ({
        requests: { ...state.requests, [request.id]: request },
        totalSizeCaptured: state.totalSizeCaptured + (request.response?.size ?? 0)
      }));
      eventDispatcher.dispatch({ type: 'RequestCompleted', payload: { request } });
    },

    clearSession: () => {
      set(initialState);
    }
  })
);

export const getRequestById = (id: RequestId): CapturedRequest | undefined => {
  return useCaptureStore.getState().requests[id];
};

export const getAllRequests = (): CapturedRequest[] => {
  const state = useCaptureStore.getState();
  return state.requestIds.map((id) => state.requests[id]);
};

export const getCaptureStatus = (): CaptureStatus => {
  return useCaptureStore.getState().status;
};

export const getTotalSizeCaptured = (): number => {
  return useCaptureStore.getState().totalSizeCaptured;
};