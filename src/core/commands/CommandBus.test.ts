import { describe, it, expect, vi, beforeEach } from 'vitest';
import { CommandBus, commandBus, sendCommand } from './CommandBus';

describe('CommandBus', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  describe('registerHandler', () => {
    it('should register a handler for a command type', () => {
      const bus = new CommandBus();
      const handler = vi.fn();
      bus.registerHandler('ClearSession', handler);

      bus.dispatch({ type: 'ClearSession' });

      expect(handler).toHaveBeenCalledWith({ type: 'ClearSession' });
    });
  });

  describe('dispatch', () => {
    it('should dispatch to the correct handler', () => {
      const bus = new CommandBus();
      const handler = vi.fn();
      bus.registerHandler('PauseCapture', handler);

      bus.dispatch({ type: 'PauseCapture' });

      expect(handler).toHaveBeenCalledTimes(1);
    });

    it('should warn when no handler is registered', () => {
      const bus = new CommandBus();

      bus.dispatch({ type: 'ClearSession' });

      expect(console.warn).toHaveBeenCalledWith(
        '[CommandBus] No handler for command: ClearSession'
      );
    });

    it('should log an error if the handler throws', () => {
      const bus = new CommandBus();
      const throwingHandler = vi.fn(() => {
        throw new Error('boom');
      });
      bus.registerHandler('ClearSession', throwingHandler);

      bus.dispatch({ type: 'ClearSession' });

      expect(console.error).toHaveBeenCalled();
    });
  });

  describe('singleton', () => {
    it('should forward a command via sendCommand', () => {
      const handler = vi.fn();
      commandBus.registerHandler('ClearSession', handler);

      sendCommand({ type: 'ClearSession' });

      expect(handler).toHaveBeenCalled();
    });
  });
});
