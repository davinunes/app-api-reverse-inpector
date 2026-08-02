import { describe, it, expect, vi, beforeEach } from 'vitest';
import {
  useSessionStore,
  getSessionById,
  getAllSessions,
  getSessionSummaries,
  getActiveSession,
  isLoadingSessions
} from './SessionStore';
import { createMockSession } from '../../test/factories';

describe('SessionStore', () => {
  beforeEach(() => {
    useSessionStore.setState({
      sessions: {},
      sessionSummaries: [],
      activeSessionId: null,
      isLoading: false
    });
    vi.clearAllMocks();
  });

  describe('addSession', () => {
    it('should add a session and its summary', () => {
      const session = createMockSession();

      useSessionStore.getState().addSession(session);

      expect(getSessionById(session.id)).toEqual(session);
      expect(getSessionSummaries()).toHaveLength(1);
      expect(getSessionSummaries()[0].id).toBe(session.id);
    });

    it('should prepend new summary to the list', () => {
      const older = createMockSession({ id: 'session-1', createdAt: 1000 });
      const newer = createMockSession({ id: 'session-2', createdAt: 2000 });

      useSessionStore.getState().addSession(older);
      useSessionStore.getState().addSession(newer);

      expect(getSessionSummaries().map(s => s.id)).toEqual(['session-2', 'session-1']);
    });

    it('should keep at most 100 summaries', () => {
      for (let i = 0; i < 105; i++) {
        useSessionStore.getState().addSession(createMockSession({ id: `session-${i}`, createdAt: i }));
      }

      expect(getSessionSummaries()).toHaveLength(100);
    });
  });

  describe('updateSession', () => {
    it('should update an existing session', () => {
      const session = createMockSession({ name: 'Old name' });
      useSessionStore.getState().addSession(session);

      useSessionStore.getState().updateSession({ ...session, name: 'New name' });

      expect(getSessionById(session.id)?.name).toBe('New name');
      expect(getSessionSummaries()[0].name).toBe('New name');
    });
  });

  describe('removeSession', () => {
    it('should remove a session and its summary', () => {
      const session = createMockSession();
      useSessionStore.getState().addSession(session);

      useSessionStore.getState().removeSession(session.id);

      expect(getSessionById(session.id)).toBeUndefined();
      expect(getSessionSummaries()).toHaveLength(0);
    });
  });

  describe('active session', () => {
    it('should set the active session', () => {
      useSessionStore.getState().setActiveSession('session-1');
      expect(getActiveSession()).toBeUndefined();

      useSessionStore.getState().addSession(createMockSession());
      useSessionStore.getState().setActiveSession('session-1');
      expect(getActiveSession()?.id).toBe('session-1');
    });

    it('should clear the active session with null', () => {
      useSessionStore.getState().addSession(createMockSession());
      useSessionStore.getState().setActiveSession('session-1');
      useSessionStore.getState().setActiveSession(null);

      expect(getActiveSession()).toBeUndefined();
    });
  });

  describe('loading state', () => {
    it('should track loading state', () => {
      expect(isLoadingSessions()).toBe(false);
      useSessionStore.getState().setLoading(true);
      expect(isLoadingSessions()).toBe(true);
    });
  });

  describe('loadSessions', () => {
    it('should load sessions and build summaries', () => {
      const s1 = createMockSession({ id: 'session-1', createdAt: 1000 });
      const s2 = createMockSession({ id: 'session-2', createdAt: 2000 });

      useSessionStore.getState().loadSessions([s1, s2]);

      expect(Object.keys(useSessionStore.getState().sessions)).toHaveLength(2);
      expect(getSessionSummaries()).toHaveLength(2);
    });
  });

  describe('selectors', () => {
    it('getAllSessions returns sessions sorted by createdAt descending', () => {
      const s1 = createMockSession({ id: 'session-1', createdAt: 1000 });
      const s2 = createMockSession({ id: 'session-2', createdAt: 3000 });
      const s3 = createMockSession({ id: 'session-3', createdAt: 2000 });

      useSessionStore.getState().loadSessions([s1, s2, s3]);

      expect(getAllSessions().map(s => s.id)).toEqual(['session-2', 'session-3', 'session-1']);
    });

    it('getSessionById returns undefined for missing session', () => {
      expect(getSessionById('missing')).toBeUndefined();
    });

    it('getActiveSession returns undefined when no active session', () => {
      expect(getActiveSession()).toBeUndefined();
    });
  });
});
