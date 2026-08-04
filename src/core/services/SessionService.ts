import type { Session, SessionSummary } from '../models';
import { useCaptureStore } from '../stores/CaptureStore';
import { useWorkspaceStore } from '../stores/WorkspaceStore';
import { useSessionStore } from '../stores/SessionStore';

const STORAGE_KEY = 'area_sessions';
const MAX_SESSIONS = 100;

/**
 * Persists and restores capture sessions using chrome.storage.local.
 *
 * Responsibilities:
 * - Load the latest sessions into the SessionStore on startup.
 * - Save the current capture+workspace as a named session.
 * - Delete, rename and activate existing sessions.
 * - Persist sessions (sorted, capped) back to storage.
 */
export class SessionService {
  static async loadSessions(): Promise<void> {
    useSessionStore.getState().setLoading(true);
    
    try {
      const sessionsMap = await this.readStoredSessions();

      // Sort by createdAt descending
      const sortedSessions = Object.values(sessionsMap)
        .sort((a, b) => b.createdAt - a.createdAt)
        .slice(0, MAX_SESSIONS);
      
      useSessionStore.getState().loadSessions(sortedSessions);
    } catch (error) {
      console.error('[SessionService] Failed to load sessions:', error);
    } finally {
      useSessionStore.getState().setLoading(false);
    }
  }

  static async saveSession(name: string): Promise<Session> {
    const captureState = useCaptureStore.getState();
    const workspaceState = useWorkspaceStore.getState();
    
    const requestIds = captureState.requestIds;
    const workspaceItemIds = workspaceState.itemIds;
    
    if (requestIds.length === 0) {
      throw new Error('No requests to save');
    }
    
    let totalSize = 0;
    let earliestTime: number = Infinity;
    let latestTime = 0;
    
    for (const requestId of requestIds) {
      const request = captureState.requests[requestId];
      if (request) {
        totalSize += request.request.size + (request.response?.size ?? 0);
        const startTime = request.timing.startTime ?? Date.now();
        if (startTime < earliestTime) earliestTime = startTime;
        const endTime = request.timing.endTime ?? 0;
        if (endTime > latestTime) latestTime = endTime;
      }
    }
    
    // earliestTime will be set since requestIds.length > 0
    const sessionCreatedAt = earliestTime === Infinity ? Date.now() : earliestTime;
    const sessionDuration = latestTime === 0 ? 0 : latestTime - earliestTime;
    
    const now = Date.now();
    const session: Session = {
      id: `session-${now}-${Math.random().toString(36).substring(2, 9)}`,
      name,
      createdAt: sessionCreatedAt,
      updatedAt: now,
      requestIds,
      workspaceItemIds,
      totalRequests: requestIds.length,
      totalSize,
      duration: sessionDuration,
      requests: Object.values(captureState.requests),
      workspaceItems: Object.values(workspaceState.items)
    };

    // Merge with what is persisted in storage so we never wipe old sessions.
    const storedSessions = await this.readStoredSessions();
    const currentSessions = useSessionStore.getState().sessions;
    const mergedSessions = { ...storedSessions, ...currentSessions, [session.id]: session };
    const cappedSessions = this.capSessions(mergedSessions);
    
    useSessionStore.setState({
      sessions: cappedSessions,
      sessionSummaries: this.toSummaries(cappedSessions),
      activeSessionId: session.id
    });
    
    // Persist to storage
    await this.persistSessions(cappedSessions);
    
    return session;
  }

  static async deleteSession(sessionId: string): Promise<void> {
    const storedSessions = await this.readStoredSessions();
    const currentSessions = useSessionStore.getState().sessions;
    // eslint-disable-next-line @typescript-eslint/no-unused-vars
    const { [sessionId]: _removed, ...mergedSessions } = { ...storedSessions, ...currentSessions };
    const cappedSessions = this.capSessions(mergedSessions);
    
    useSessionStore.setState({
      sessions: cappedSessions,
      sessionSummaries: this.toSummaries(cappedSessions)
    });
    
    await this.persistSessions(cappedSessions);
  }

  static async renameSession(sessionId: string, newName: string): Promise<void> {
    const storedSessions = await this.readStoredSessions();
    const currentSessions = useSessionStore.getState().sessions;
    const mergedSessions = { ...storedSessions, ...currentSessions };
    const session = mergedSessions[sessionId];
    if (!session) return;
    
    const updatedSession = { ...session, name: newName, updatedAt: Date.now() };
    const finalSessions = { ...mergedSessions, [sessionId]: updatedSession };
    const cappedSessions = this.capSessions(finalSessions);
    
    useSessionStore.setState({
      sessions: cappedSessions,
      sessionSummaries: this.toSummaries(cappedSessions)
    });
    await this.persistSessions(cappedSessions);
  }

  static async setActiveSession(sessionId: string | null): Promise<void> {
    useSessionStore.getState().setActiveSession(sessionId);
  }

  static async loadSessionToCapture(sessionId: string): Promise<void> {
    const session = useSessionStore.getState().sessions[sessionId];
    if (!session) return;

    // Clear current capture
    useCaptureStore.getState().clearSession();
    useWorkspaceStore.getState().clearWorkspace();

    // Restore captured requests
    const requests = session.requests ?? [];
    for (const request of requests) {
      useCaptureStore.getState().addRequest(request);
    }

    // Restore workspace items
    const workspaceItems = session.workspaceItems ?? [];
    for (const item of workspaceItems) {
      useWorkspaceStore.getState().addItem(item);
    }

    useSessionStore.getState().setActiveSession(sessionId);
  }

  private static async readStoredSessions(): Promise<Record<string, Session>> {
    const result = await chrome.storage.local.get([STORAGE_KEY]);
    const sessionsData = (result[STORAGE_KEY] as Session[] | undefined) ?? [];
    const map: Record<string, Session> = {};
    for (const session of sessionsData) {
      map[session.id] = session;
    }
    return map;
  }

  private static capSessions(sessions: Record<string, Session>): Record<string, Session> {
    const capped = Object.values(sessions)
      .sort((a, b) => b.createdAt - a.createdAt)
      .slice(0, MAX_SESSIONS);
    const map: Record<string, Session> = {};
    for (const session of capped) {
      map[session.id] = session;
    }
    return map;
  }

  private static toSummaries(sessions: Record<string, Session>): SessionSummary[] {
    return Object.values(sessions)
      .sort((a, b) => b.createdAt - a.createdAt)
      .map((session) => ({
        id: session.id,
        name: session.name,
        createdAt: session.createdAt,
        totalRequests: session.totalRequests,
        totalSize: session.totalSize,
        duration: session.duration
      }));
  }

  private static async persistSessions(sessions: Record<string, Session>): Promise<void> {
    const sessionsArray = Object.values(sessions)
      .sort((a, b) => b.createdAt - a.createdAt)
      .slice(0, MAX_SESSIONS);
    
    await chrome.storage.local.set({ [STORAGE_KEY]: sessionsArray });
  }
}

export const sessionService = new SessionService();