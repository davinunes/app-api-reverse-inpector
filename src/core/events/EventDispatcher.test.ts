import { describe, it, expect, vi, beforeEach } from 'vitest';
import { EventDispatcher } from './EventDispatcher';

describe('EventDispatcher', () => {
  let dispatcher: EventDispatcher;

  beforeEach(() => {
    dispatcher = new EventDispatcher();
    vi.clearAllMocks();
  });

  describe('subscribe', () => {
    it('should invoke the listener on dispatch', () => {
      const listener = vi.fn();
      dispatcher.subscribe(listener);

      dispatcher.dispatch({ type: 'CaptureStarted' });

      expect(listener).toHaveBeenCalledWith({ type: 'CaptureStarted' });
    });

    it('should return an unsubscribe function', () => {
      const listener = vi.fn();
      const unsubscribe = dispatcher.subscribe(listener);

      unsubscribe();
      dispatcher.dispatch({ type: 'CaptureStarted' });

      expect(listener).not.toHaveBeenCalled();
    });

    it('should unsubscribe only the specific listener', () => {
      const listenerA = vi.fn();
      const listenerB = vi.fn();
      const unsubscribeA = dispatcher.subscribe(listenerA);
      dispatcher.subscribe(listenerB);

      unsubscribeA();
      dispatcher.dispatch({ type: 'CaptureStarted' });

      expect(listenerA).not.toHaveBeenCalled();
      expect(listenerB).toHaveBeenCalledTimes(1);
    });

    it('should call all listeners in order', () => {
      const order: string[] = [];
      dispatcher.subscribe(() => order.push('a'));
      dispatcher.subscribe(() => order.push('b'));

      dispatcher.dispatch({ type: 'CaptureStarted' });

      expect(order).toEqual(['a', 'b']);
    });
  });

  describe('dispatch', () => {
    it('should continue dispatching when a listener throws', () => {
      const throwingListener = vi.fn(() => {
        throw new Error('boom');
      });
      const normalListener = vi.fn();
      dispatcher.subscribe(throwingListener);
      dispatcher.subscribe(normalListener);

      dispatcher.dispatch({ type: 'CaptureStarted' });

      expect(console.error).toHaveBeenCalled();
      expect(normalListener).toHaveBeenCalledTimes(1);
    });

    it('should do nothing with no listeners', () => {
      expect(() => dispatcher.dispatch({ type: 'CaptureStarted' })).not.toThrow();
    });
  });

  describe('clear', () => {
    it('should remove all listeners', () => {
      const listener = vi.fn();
      dispatcher.subscribe(listener);

      dispatcher.clear();
      dispatcher.dispatch({ type: 'CaptureStarted' });

      expect(listener).not.toHaveBeenCalled();
    });
  });
});
