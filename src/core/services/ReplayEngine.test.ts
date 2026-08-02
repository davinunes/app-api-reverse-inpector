import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { ReplayEngine } from './ReplayEngine';
import type { ReplayRequest } from './ReplayEngine';

const createMockReplayRequest = (overrides: Partial<ReplayRequest> = {}): ReplayRequest => ({
  id: 'req-1',
  method: 'GET',
  url: 'https://api.example.com/users',
  headers: { 'content-type': 'application/json' },
  body: null,
  ...overrides
});

const mockFetchResponse = (overrides: Partial<Response> = {}) => {
  const headers = new Headers({ 'content-type': 'application/json' });
  headers.forEach = vi.fn((cb: (value: string, key: string) => void) => {
    cb('application/json', 'content-type');
  });

  return {
    status: 200,
    statusText: 'OK',
    headers: {
      forEach: headers.forEach,
      get: vi.fn(() => 'application/json')
    },
    text: vi.fn().mockResolvedValue('{"ok":true}'),
    ...overrides
  } as unknown as Response;
};

describe('ReplayEngine', () => {
  let engine: ReplayEngine;

  beforeEach(() => {
    engine = new ReplayEngine();
    vi.stubGlobal('fetch', vi.fn());
    vi.spyOn(globalThis.performance, 'now').mockReturnValue(1000);
  });

  afterEach(() => {
    vi.unstubAllGlobals();
    vi.restoreAllMocks();
  });

  describe('replayRequests', () => {
    it('should replay all requests and return responses', async () => {
      vi.mocked(fetch).mockResolvedValue(mockFetchResponse());

      const results = await engine.replayRequests([createMockReplayRequest()]);

      expect(results).toHaveLength(1);
      expect(results[0].status).toBe(200);
      expect(results[0].body).toBe('{"ok":true}');
      expect(results[0].duration).toBe(0);
      expect(fetch).toHaveBeenCalledTimes(1);
    });

    it('should use default options when none provided', async () => {
      vi.mocked(fetch).mockResolvedValue(mockFetchResponse());

      await engine.replayRequests([createMockReplayRequest()]);

      const fetchOptions = vi.mocked(fetch).mock.calls[0][1] as RequestInit;
      expect(fetchOptions.method).toBe('GET');
      expect(fetchOptions.redirect).toBe('follow');
    });

    it('should pass method, headers and body to fetch', async () => {
      vi.mocked(fetch).mockResolvedValue(mockFetchResponse());

      await engine.replayRequests([
        createMockReplayRequest({ method: 'POST', body: '{"name":"John"}' })
      ]);

      const fetchOptions = vi.mocked(fetch).mock.calls[0][1] as RequestInit;
      expect(fetchOptions.method).toBe('POST');
      expect(fetchOptions.body).toBe('{"name":"John"}');
    });

    it('should handle non-json content type without reading body', async () => {
      const response = mockFetchResponse();
      vi.mocked(response.headers.get).mockReturnValue('application/octet-stream');
      vi.mocked(fetch).mockResolvedValue(response);

      const results = await engine.replayRequests([createMockReplayRequest()]);

      expect(results[0].body).toBeNull();
    });

    it('should call onProgress for each request', async () => {
      vi.mocked(fetch).mockResolvedValue(mockFetchResponse());
      const onProgress = vi.fn();

      await engine.replayRequests(
        [createMockReplayRequest({ id: 'req-1' }), createMockReplayRequest({ id: 'req-2' })],
        { onProgress }
      );

      expect(onProgress).toHaveBeenCalledTimes(2);
      expect(onProgress).toHaveBeenNthCalledWith(1, 0, 2, expect.objectContaining({ id: 'req-1' }));
    });

    it('should call onRequestComplete for each request', async () => {
      vi.mocked(fetch).mockResolvedValue(mockFetchResponse());
      const onRequestComplete = vi.fn();

      await engine.replayRequests([createMockReplayRequest()], { onRequestComplete });

      expect(onRequestComplete).toHaveBeenCalledTimes(1);
      expect(onRequestComplete.mock.calls[0][1].status).toBe(200);
    });

    it('should call onError and push error result when fetch fails', async () => {
      vi.mocked(fetch).mockRejectedValue(new Error('network down'));
      const onError = vi.fn();

      const results = await engine.replayRequests([createMockReplayRequest()], { onError });

      expect(onError).toHaveBeenCalledTimes(1);
      expect(results[0].status).toBe(0);
      expect(results[0].statusText).toBe('network down');
    });

    it('should wrap non-Error rejections into Error', async () => {
      vi.mocked(fetch).mockRejectedValue('string error');

      const results = await engine.replayRequests([createMockReplayRequest()]);

      expect(results[0].statusText).toBe('string error');
    });

    it('should stop processing when stop is called', async () => {
      vi.mocked(fetch).mockImplementation(() => {
        engine.stop();
        return Promise.resolve(mockFetchResponse());
      });

      const results = await engine.replayRequests([
        createMockReplayRequest({ id: 'req-1' }),
        createMockReplayRequest({ id: 'req-2' })
      ]);

      expect(results).toHaveLength(1);
    });
  });

  describe('stop and getIsRunning', () => {
    it('should expose running state', () => {
      expect(engine.getIsRunning()).toBe(false);
    });

    it('should set isRunning false when stopped', () => {
      engine.replayRequests([createMockReplayRequest()]);
      engine.stop();
      expect(engine.getIsRunning()).toBe(false);
    });
  });

  describe('delay between requests', () => {
    it('should not delay when delayBetweenRequests is 0', async () => {
      vi.mocked(fetch).mockResolvedValue(mockFetchResponse());
      const sleepSpy = vi.spyOn(engine as never, 'sleep');

      await engine.replayRequests(
        [createMockReplayRequest({ id: 'req-1' }), createMockReplayRequest({ id: 'req-2' })],
        { delayBetweenRequests: 0 }
      );

      expect(sleepSpy).not.toHaveBeenCalled();
    });
  });
});
