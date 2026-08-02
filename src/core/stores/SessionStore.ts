import { create } from 'zustand';
import type { SessionStoreState, Session, SessionSummary } from './StoreContracts';

interface SessionStoreActions {
  addSession: (session: Session) => void;
  updateSession: (session: Session) => void;
  removeSession: (sessionId: string) => void;
  setActiveSession: (sessionId: string | null) => void;
  setLoading: (isLoading: boolean) => void;
  loadSessions: (sessions: Session[]) => void;
}

const initialState: SessionStoreState = {
  sessions: {},
  sessionSummaries: [],
  activeSessionId: null,
  isLoading: false
};

export const useSessionStore = create<SessionStoreState & SessionStoreActions>()(
  (set) => ({
    ...initialState,

    addSession: (session: Session) => {
      set((state) => {
        const newSessions = { ...state.sessions, [session.id]: session };
        const summary: SessionSummary = {
          id: session.id,
          name: session.name,
          createdAt: session.createdAt,
          totalRequests: session.totalRequests,
          totalSize: session.totalSize,
          duration: session.duration
        };
        const newSummaries = [summary, ...state.sessionSummaries].slice(0, 100);
        return { sessions: newSessions, sessionSummaries: newSummaries };
      });
    },

    updateSession: (session: Session) => {
      set((state) => {
        const newSessions = { ...state.sessions, [session.id]: session };
        const newSummaries = state.sessionSummaries.map((s) =>
          s.id === session.id
            ? {
                id: session.id,
                name: session.name,
                createdAt: session.createdAt,
                totalRequests: session.totalRequests,
                totalSize: session.totalSize,
                duration: session.duration
              }
            : s
        );
        return { sessions: newSessions, sessionSummaries: newSummaries };
      });
    },

    removeSession: (sessionId: string) => {
      set((state) => {
        // eslint-disable-next-line @typescript-eslint/no-unused-vars
        const { [sessionId]: _removed, ...newSessions } = state.sessions;
        const newSummaries = state.sessionSummaries.filter((s) => s.id !== sessionId);
        return { sessions: newSessions, sessionSummaries: newSummaries };
      });
    },

    setActiveSession: (sessionId: string | null) => {
      set({ activeSessionId: sessionId });
    },

    setLoading: (isLoading: boolean) => {
      set({ isLoading });
    },

    loadSessions: (sessions: Session[]) => {
      const sessionsMap: Record<string, Session> = {};
      const summaries: SessionSummary[] = [];
      
      for (const session of sessions) {
        sessionsMap[session.id] = session;
        summaries.push({
          id: session.id,
          name: session.name,
          createdAt: session.createdAt,
          totalRequests: session.totalRequests,
          totalSize: session.totalSize,
          duration: session.duration
        });
      }
      
      set({ sessions: sessionsMap, sessionSummaries: summaries });
    }
  })
);

export const getSessionById = (id: string): Session | undefined => {
  return useSessionStore.getState().sessions[id];
};

export const getAllSessions = (): Session[] => {
  const state = useSessionStore.getState();
  return Object.values(state.sessions).sort((a, b) => b.createdAt - a.createdAt);
};

export const getSessionSummaries = (): SessionSummary[] => {
  return useSessionStore.getState().sessionSummaries;
};

export const getActiveSession = (): Session | undefined => {
  const state = useSessionStore.getState();
  return state.activeSessionId ? state.sessions[state.activeSessionId] : undefined;
};

export const isLoadingSessions = (): boolean => {
  return useSessionStore.getState().isLoading;
};