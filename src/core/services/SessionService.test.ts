import { describe, it, expect, vi, beforeEach } from 'vitest';
import { SessionService } from './SessionService';
import { useSessionStore, getSessionById } from '../stores/SessionStore';
import { useCaptureStore } from '../stores/CaptureStore';
import { useWorkspaceStore } from '../stores/WorkspaceStore';
import { createMockRequest, createMockSession } from '../../test/factories';

describe('SessionService', () => {
  beforeEach(() => {
    useSessionStore.setState({ sessions: {}, sessionSummaries: [], activeSessionId: null, isLoading: false });
    useCaptureStore.setState({ status: 'idle', requests: {}, requestIds: [], totalSizeCaptured: 0 });
    useWorkspaceStore.setState({ items: {}, itemIds: [], isExporting: false });
    vi.clearAllMocks();
    const getMock = chrome.storage.local.get as ReturnType<typeof vi.fn>;
    getMock.mockReset();
    getMock.mockResolvedValue({});
  });

  describe('loadSessions', () => {
    it('should load sessions from storage into the store', async () => {
      const storedSession = createMockSession();
      const getMock = chrome.storage.local.get as ReturnType<typeof vi.fn>;
      getMock.mockResolvedValue({ area_sessions: [storedSession] });

      await SessionService.loadSessions();

      expect(useSessionStore.getState().sessions[storedSession.id]).toEqual(storedSession);
      expect(useSessionStore.getState().isLoading).toBe(false);
    });

    it('should handle empty storage', async () => {
      const getMock = chrome.storage.local.get as ReturnType<typeof vi.fn>;
      getMock.mockResolvedValue({});

      await SessionService.loadSessions();

      expect(Object.keys(useSessionStore.getState().sessions)).toHaveLength(0);
      expect(useSessionStore.getState().isLoading).toBe(false);
    });

    it('should log an error if loading fails', async () => {
      const getMock = chrome.storage.local.get as ReturnType<typeof vi.fn>;
      getMock.mockRejectedValue(new Error('storage error'));

      await SessionService.loadSessions();

      expect(console.error).toHaveBeenCalled();
      expect(useSessionStore.getState().isLoading).toBe(false);
    });
  });

  describe('saveSession', () => {
    it('should throw when there are no requests', async () => {
      await expect(SessionService.saveSession('My session')).rejects.toThrow('No requests to save');
    });

    it('should create and persist a session from capture state', async () => {
      const request = createMockRequest({ id: 'req-1' });
      useCaptureStore.getState().addRequest(request);

      const session = await SessionService.saveSession('My session');

      expect(session.name).toBe('My session');
      expect(session.totalRequests).toBe(1);
      expect(session.totalSize).toBe(25);
      expect(session.requests).toHaveLength(1);
      expect(session.requests?.[0].id).toBe('req-1');
      expect(useSessionStore.getState().activeSessionId).toBe(session.id);
      expect(chrome.storage.local.set).toHaveBeenCalled();
    });

    it('should compute total size including request and response sizes', async () => {
      const request = createMockRequest({
        id: 'req-1',
        request: { headers: {}, body: 'body', mimeType: 'text/plain', size: 10 },
        response: { status: 200, statusText: 'OK', headers: {}, body: 'resp', mimeType: 'text/plain', size: 5 }
      });
      useCaptureStore.getState().addRequest(request);

      const session = await SessionService.saveSession('Sized');

      expect(session.totalSize).toBe(15);
    });

    it('should include workspace items in the session', async () => {
      useCaptureStore.getState().addRequest(createMockRequest({ id: 'req-1' }));
      useWorkspaceStore.setState({
        items: { 'ws-1': { id: 'ws-1', requestId: 'req-1', title: 'GET /users', order: 0 } },
        itemIds: ['ws-1'],
        isExporting: false
      });

      const session = await SessionService.saveSession('With workspace');

      expect(session.workspaceItemIds).toEqual(['ws-1']);
      expect(session.workspaceItems).toHaveLength(1);
      expect(session.workspaceItems?.[0].id).toBe('ws-1');
    });

    it('should preserve previously stored sessions even when the store is empty', async () => {
      const existing = createMockSession({ id: 'existing-1', name: 'Old session' });
      const getMock = chrome.storage.local.get as ReturnType<typeof vi.fn>;
      getMock.mockResolvedValue({ area_sessions: [existing] });

      useCaptureStore.getState().addRequest(createMockRequest({ id: 'req-1' }));

      const session = await SessionService.saveSession('New session');

      const storedSessions = (chrome.storage.local.set as ReturnType<typeof vi.fn>).mock.calls[0][0]
        .area_sessions as Array<{ id: string; name: string }>;
      const storedIds = storedSessions.map(s => s.id);
      expect(storedIds).toContain('existing-1');
      expect(storedIds).toContain(session.id);
      expect(useSessionStore.getState().sessions['existing-1']).toBeDefined();
    });

    it('should cap stored sessions at the maximum', async () => {
      const stored = Array.from({ length: 100 }, (_, i) =>
        createMockSession({ id: `old-${i}`, name: `Old ${i}`, createdAt: i })
      );
      const getMock = chrome.storage.local.get as ReturnType<typeof vi.fn>;
      getMock.mockResolvedValue({ area_sessions: stored });

      useCaptureStore.getState().addRequest(createMockRequest({ id: 'req-1' }));

      const session = await SessionService.saveSession('New session');

      const storedSessions = (chrome.storage.local.set as ReturnType<typeof vi.fn>).mock.calls[0][0]
        .area_sessions as Array<{ id: string }>;
      expect(storedSessions).toHaveLength(100);
      expect(storedSessions.some(s => s.id === session.id)).toBe(true);
    });
  });

  describe('deleteSession', () => {
    it('should remove the session and persist', async () => {
      useSessionStore.getState().addSession(createMockSession());

      await SessionService.deleteSession('session-1');

      expect(getSessionById('session-1')).toBeUndefined();
      expect(useSessionStore.getState().sessionSummaries).toHaveLength(0);
      expect(chrome.storage.local.set).toHaveBeenCalled();
    });
  });

  describe('renameSession', () => {
    it('should rename a session and persist', async () => {
      useSessionStore.getState().addSession(createMockSession());

      await SessionService.renameSession('session-1', 'Renamed');

      expect(getSessionById('session-1')?.name).toBe('Renamed');
      expect(useSessionStore.getState().sessionSummaries[0].name).toBe('Renamed');
      expect(chrome.storage.local.set).toHaveBeenCalled();
    });

    it('should do nothing for a missing session', async () => {
      await SessionService.renameSession('missing', 'Renamed');

      expect(chrome.storage.local.set).not.toHaveBeenCalled();
    });
  });

  describe('setActiveSession', () => {
    it('should set the active session', async () => {
      await SessionService.setActiveSession('session-1');
      expect(useSessionStore.getState().activeSessionId).toBe('session-1');
    });
  });

  describe('loadSessionToCapture', () => {
    it('should clear capture and workspace then set active session', async () => {
      useCaptureStore.getState().addRequest(createMockRequest({ id: 'req-1' }));
      useWorkspaceStore.setState({
        items: { 'ws-1': { id: 'ws-1', requestId: 'req-1', title: 'GET', order: 0 } },
        itemIds: ['ws-1'],
        isExporting: false
      });
      useSessionStore.getState().addSession(createMockSession());

      await SessionService.loadSessionToCapture('session-1');

      expect(useCaptureStore.getState().requestIds).toHaveLength(0);
      expect(useWorkspaceStore.getState().itemIds).toHaveLength(0);
      expect(useSessionStore.getState().activeSessionId).toBe('session-1');
    });

    it('should restore captured requests and workspace items from the session', async () => {
      const request = createMockRequest({ id: 'req-1' });
      const item = { id: 'ws-1', requestId: 'req-1', title: 'GET /users', order: 0 };
      const session: ReturnType<typeof createMockSession> = {
        ...createMockSession(),
        requests: [request],
        workspaceItems: [item]
      };
      useSessionStore.getState().addSession(session);

      await SessionService.loadSessionToCapture('session-1');

      expect(useCaptureStore.getState().requests['req-1']).toBeDefined();
      expect(useCaptureStore.getState().requests['req-1'].url).toBe(request.url);
      expect(useWorkspaceStore.getState().items['ws-1']).toEqual(item);
    });

    it('should do nothing for a missing session', async () => {
      useCaptureStore.getState().addRequest(createMockRequest({ id: 'req-1' }));

      await SessionService.loadSessionToCapture('missing');

      expect(useCaptureStore.getState().requestIds).toHaveLength(1);
    });
  });
});
