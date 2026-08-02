import { vi } from 'vitest';

Object.defineProperty(global, 'chrome', {
  value: {
    debugger: {
      attach: vi.fn().mockResolvedValue(undefined),
      detach: vi.fn().mockResolvedValue(undefined),
      sendCommand: vi.fn().mockResolvedValue(undefined),
      onEvent: {
        addListener: vi.fn(),
        removeListener: vi.fn()
      }
    },
    runtime: {
      onMessage: {
        addListener: vi.fn()
      }
    },
    tabs: {
      onRemoved: {
        addListener: vi.fn()
      }
    },
    storage: {
      local: {
        get: vi.fn().mockResolvedValue({}),
        set: vi.fn().mockResolvedValue(undefined)
      }
    },
    downloads: {
      download: vi.fn().mockResolvedValue(undefined)
    }
  },
  writable: true
});

vi.mock('zustand', () => ({
  create: (fn: (set: (partial: Record<string, unknown>) => void, get: () => Record<string, unknown>) => Record<string, unknown>) => {
    let state: Record<string, unknown> = {};
    const setFn = (partial: Record<string, unknown>) => {
      state = { ...state, ...partial };
    };
    const getFn = () => state;
    fn(setFn, getFn);
    return () => state;
  }
}));

console.error = vi.fn();
console.warn = vi.fn();