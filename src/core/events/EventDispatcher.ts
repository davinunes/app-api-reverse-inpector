import type { AppEvent } from './EventContracts';

type EventListener = (event: AppEvent) => void;

class EventDispatcher {
  private listeners: EventListener[] = [];

  subscribe(listener: EventListener): () => void {
    this.listeners.push(listener);
    return () => {
      const index = this.listeners.indexOf(listener);
      if (index !== -1) {
        this.listeners.splice(index, 1);
      }
    };
  }

  dispatch(event: AppEvent): void {
    for (const listener of this.listeners) {
      try {
        listener(event);
      } catch (error) {
        console.error('[EventDispatcher] Error in listener:', error);
      }
    }
  }

  clear(): void {
    this.listeners = [];
  }
}

export const eventDispatcher = new EventDispatcher();