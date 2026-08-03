import { describe, it, expect, beforeEach, vi } from 'vitest';
import { useMergeStore, isMergeOpen, getMergeResult } from './MergeStore';
import type { MergeResult } from './StoreContracts';
import { eventDispatcher } from '../events/EventDispatcher';

const makeResult = (overrides: Partial<MergeResult> = {}): MergeResult => ({
  requestSchema: null,
  responseSchema: {
    type: 'object',
    properties: {
      id: { type: 'integer' },
      email: { type: 'string', format: 'email', isOptional: true }
    }
  },
  itemCount: 2,
  headers: {},
  ...overrides
});

describe('MergeStore', () => {
  beforeEach(() => {
    useMergeStore.setState({ isOpen: false, result: null });
    vi.clearAllMocks();
    eventDispatcher.clear();
  });

  describe('openMerge', () => {
    it('should open the merge view with the given result', () => {
      const result = makeResult();

      useMergeStore.getState().openMerge(result);

      expect(isMergeOpen()).toBe(true);
      expect(getMergeResult()).toEqual(result);
    });
  });

  describe('closeMerge', () => {
    it('should close the merge view and clear the result', () => {
      useMergeStore.getState().openMerge(makeResult());

      useMergeStore.getState().closeMerge();

      expect(isMergeOpen()).toBe(false);
      expect(getMergeResult()).toBeNull();
    });
  });
});
