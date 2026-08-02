const createMockFn = <T extends (...args: unknown[]) => unknown>(implementation?: T) => {
  const mockFn = (...args: unknown[]) => {
    if (implementation) {
      return implementation(...args);
    }
    return undefined;
  };
  (mockFn as any).mockResolvedValue = (value: unknown) => {
    const fn = (...args: unknown[]) => Promise.resolve(value);
    (fn as any).mockResolvedValue = (v: unknown) => createMockFn().mockResolvedValue(v);
    return fn;
  };
  (mockFn as any).mockImplementation = (impl: T) => createMockFn(impl);
  return mockFn as T & { mockResolvedValue: (value: unknown) => T; mockImplementation: (impl: T) => T };
};

Object.defineProperty(global, 'chrome', {
  value: {
    debugger: {
      attach: createMockFn().mockResolvedValue(undefined),
      detach: createMockFn().mockResolvedValue(undefined),
      sendCommand: createMockFn().mockResolvedValue(undefined),
      onEvent: {
        addListener: createMockFn(),
        removeListener: createMockFn()
      }
    },
    runtime: {
      onMessage: {
        addListener: createMockFn()
      }
    },
    tabs: {
      onRemoved: {
        addListener: createMockFn()
      }
    },
    storage: {
      local: {
        get: createMockFn().mockResolvedValue({}),
        set: createMockFn().mockResolvedValue(undefined)
      }
    },
    downloads: {
      download: createMockFn().mockResolvedValue(undefined)
    }
  },
  writable: true,
  configurable: true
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