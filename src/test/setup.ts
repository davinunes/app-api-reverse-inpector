import { vi } from 'vitest';

const mockChromeDebugger = {
  attach: vi.fn().mockResolvedValue(undefined),
  detach: vi.fn().mockResolvedValue(undefined),
  sendCommand: vi.fn().mockResolvedValue(undefined),
  onEvent: {
    addListener: vi.fn(),
    removeListener: vi.fn()
  }
};

Object.defineProperty(globalThis, 'chrome', {
  value: {
    debugger: mockChromeDebugger,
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
  writable: true,
  configurable: true
});

console.error = vi.fn();
console.warn = vi.fn();