import { describe, it, expect, vi, beforeEach } from 'vitest';
import { useCaptureStore, getAllRequests, getRequestById, getCaptureStatus, getTotalSizeCaptured } from './CaptureStore';
import type { CapturedRequest, RequestId, HttpMethod } from '../models';

const createMockRequest = (overrides: Partial<CapturedRequest> = {}): CapturedRequest => ({
  id: 'req-1' as RequestId,
  method: 'GET' as HttpMethod,
  url: 'https://api.example.com/users',
  status: 'completed',
  request: {
    headers: { 'content-type': 'application/json' },
    body: null,
    mimeType: 'application/json',
    size: 0
  },
  response: {
    status: 200,
    statusText: 'OK',
    headers: { 'content-type': 'application/json' },
    body: '{"id":1,"name":"John"}',
    mimeType: 'application/json',
    size: 25
  },
  timing: {
    startTime: 1000,
    endTime: 1100,
    duration: 100
  },
  ...overrides
});

describe('CaptureStore', () => {
  beforeEach(() => {
    useCaptureStore.setState({
      status: 'idle',
      requests: {},
      requestIds: [],
      totalSizeCaptured: 0
    });
    vi.clearAllMocks();
  });

  describe('setStatus', () => {
    it('should set status to capturing', () => {
      useCaptureStore.getState().setStatus('capturing');
      expect(getCaptureStatus()).toBe('capturing');
    });

    it('should set status to stopped', () => {
      useCaptureStore.getState().setStatus('capturing');
      useCaptureStore.getState().setStatus('stopped');
      expect(getCaptureStatus()).toBe('stopped');
    });

    it('should set status to paused', () => {
      useCaptureStore.getState().setStatus('capturing');
      useCaptureStore.getState().setStatus('paused');
      expect(getCaptureStatus()).toBe('paused');
    });
  });

  describe('addRequest', () => {
    it('should add a request to the store', () => {
      const request = createMockRequest({ id: 'req-1' as RequestId });
      useCaptureStore.getState().addRequest(request);

      const requests = getAllRequests();
      expect(requests).toHaveLength(1);
      expect(requests[0].id).toBe('req-1');
    });

    it('should maintain insertion order', () => {
      const req1 = createMockRequest({ id: 'req-1' as RequestId });
      const req2 = createMockRequest({ id: 'req-2' as RequestId, url: 'https://api.example.com/posts' });

      useCaptureStore.getState().addRequest(req1);
      useCaptureStore.getState().addRequest(req2);

      const requests = getAllRequests();
      expect(requests).toHaveLength(2);
      expect(requests[0].id).toBe('req-1');
      expect(requests[1].id).toBe('req-2');
    });

    it('should update total size captured', () => {
      const request = createMockRequest({ id: 'req-1' as RequestId });
      useCaptureStore.getState().addRequest(request);

      expect(getTotalSizeCaptured()).toBe(25);
    });
  });

  describe('updateRequest', () => {
    it('should update an existing request', () => {
      const request = createMockRequest({ id: 'req-1' as RequestId, status: 'pending' });
      useCaptureStore.getState().addRequest(request);

      const updatedRequest = createMockRequest({
        id: 'req-1' as RequestId,
        status: 'completed',
        response: {
          status: 200,
          statusText: 'OK',
          headers: {},
          body: '{"id":1}',
          mimeType: 'application/json',
          size: 10
        }
      });

      useCaptureStore.getState().updateRequest(updatedRequest);

      const requests = getAllRequests();
      expect(requests).toHaveLength(1);
      expect(requests[0].status).toBe('completed');
      expect(requests[0].response?.size).toBe(10);
    });
  });

  describe('clearSession', () => {
    it('should clear all requests and reset state', () => {
      const req1 = createMockRequest({ id: 'req-1' as RequestId });
      const req2 = createMockRequest({ id: 'req-2' as RequestId });

      useCaptureStore.getState().addRequest(req1);
      useCaptureStore.getState().addRequest(req2);
      useCaptureStore.getState().setStatus('capturing');

      useCaptureStore.getState().clearSession();

      expect(getAllRequests()).toHaveLength(0);
      expect(getCaptureStatus()).toBe('idle');
      expect(getTotalSizeCaptured()).toBe(0);
    });
  });

  describe('memory cap', () => {
    it('should prune the oldest requests beyond the cap', () => {
      for (let i = 0; i < 1010; i++) {
        useCaptureStore.getState().addRequest(createMockRequest({ id: `req-${i}` as RequestId }));
      }

      expect(getAllRequests()).toHaveLength(1000);
      expect(getRequestById('req-0' as RequestId)).toBeUndefined();
      expect(getRequestById('req-9' as RequestId)).toBeUndefined();
      expect(getRequestById('req-10' as RequestId)).toBeDefined();
      expect(getRequestById('req-1009' as RequestId)).toBeDefined();
    });

    it('should subtract pruned sizes from totalSizeCaptured', () => {
      for (let i = 0; i < 1010; i++) {
        useCaptureStore.getState().addRequest(createMockRequest({ id: `req-${i}` as RequestId }));
      }

      expect(getTotalSizeCaptured()).toBe(1000 * 25);
    });
  });
});