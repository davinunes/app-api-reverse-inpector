import { describe, it, expect, vi, beforeEach } from 'vitest';
import {
  useWorkspaceStore,
  getWorkspaceItemById,
  getAllWorkspaceItems,
  getWorkspaceItemIds,
  isExporting
} from './WorkspaceStore';
import type { WorkspaceItemId } from '../models';
import { createMockWorkspaceItem } from '../../test/factories';
import { eventDispatcher } from '../events/EventDispatcher';

describe('WorkspaceStore', () => {
  beforeEach(() => {
    useWorkspaceStore.setState({
      items: {},
      itemIds: [],
      isExporting: false
    });
    vi.clearAllMocks();
    eventDispatcher.clear();
  });

  describe('addItem', () => {
    it('should add an item to the workspace', () => {
      const item = createMockWorkspaceItem();
      useWorkspaceStore.getState().addItem(item);

      expect(getAllWorkspaceItems()).toHaveLength(1);
      expect(getWorkspaceItemById(item.id)).toEqual(item);
      expect(getWorkspaceItemIds()).toEqual(['ws-1']);
    });

    it('should not add duplicate items with same id', () => {
      const item = createMockWorkspaceItem();
      useWorkspaceStore.getState().addItem(item);
      useWorkspaceStore.getState().addItem(item);

      expect(getAllWorkspaceItems()).toHaveLength(1);
    });

    it('should dispatch WorkspaceItemAdded event', () => {
      const listener = vi.fn();
      eventDispatcher.subscribe(listener);
      const item = createMockWorkspaceItem();

      useWorkspaceStore.getState().addItem(item);

      expect(listener).toHaveBeenCalledWith({
        type: 'WorkspaceItemAdded',
        payload: { item }
      });
    });
  });

  describe('removeItem', () => {
    it('should remove an item from the workspace', () => {
      const item = createMockWorkspaceItem();
      useWorkspaceStore.getState().addItem(item);
      useWorkspaceStore.getState().removeItem(item.id);

      expect(getAllWorkspaceItems()).toHaveLength(0);
      expect(getWorkspaceItemById(item.id)).toBeUndefined();
    });

    it('should dispatch WorkspaceItemRemoved event', () => {
      const listener = vi.fn();
      eventDispatcher.subscribe(listener);
      const item = createMockWorkspaceItem();
      useWorkspaceStore.getState().addItem(item);

      useWorkspaceStore.getState().removeItem(item.id);

      expect(listener).toHaveBeenCalledWith({
        type: 'WorkspaceItemRemoved',
        payload: { itemId: item.id }
      });
    });
  });

  describe('renameItem', () => {
    it('should rename an item', () => {
      const item = createMockWorkspaceItem({ title: 'Old title' });
      useWorkspaceStore.getState().addItem(item);
      useWorkspaceStore.getState().renameItem(item.id, 'New title');

      expect(getWorkspaceItemById(item.id)?.title).toBe('New title');
    });

    it('should do nothing if item does not exist', () => {
      useWorkspaceStore.getState().renameItem('ws-missing' as WorkspaceItemId, 'New title');

      expect(getAllWorkspaceItems()).toHaveLength(0);
    });
  });

  describe('reorderItems', () => {
    it('should reorder items', () => {
      useWorkspaceStore.getState().addItem(createMockWorkspaceItem({ id: 'ws-1', requestId: 'req-1' }));
      useWorkspaceStore.getState().addItem(createMockWorkspaceItem({ id: 'ws-2', requestId: 'req-2' }));

      useWorkspaceStore.getState().reorderItems(['ws-2', 'ws-1']);

      expect(getWorkspaceItemIds()).toEqual(['ws-2', 'ws-1']);
    });
  });

  describe('clearWorkspace', () => {
    it('should clear all items and reset state', () => {
      useWorkspaceStore.getState().addItem(createMockWorkspaceItem());
      useWorkspaceStore.getState().setExporting(true);

      useWorkspaceStore.getState().clearWorkspace();

      expect(getAllWorkspaceItems()).toHaveLength(0);
      expect(isExporting()).toBe(false);
    });
  });

  describe('selectors', () => {
    it('getAllWorkspaceItems returns items in order', () => {
      const item1 = createMockWorkspaceItem({ id: 'ws-1', requestId: 'req-1' });
      const item2 = createMockWorkspaceItem({ id: 'ws-2', requestId: 'req-2' });
      useWorkspaceStore.getState().addItem(item1);
      useWorkspaceStore.getState().addItem(item2);

      const items = getAllWorkspaceItems();
      expect(items.map(i => i.id)).toEqual(['ws-1', 'ws-2']);
    });

    it('getWorkspaceItemById returns undefined for missing item', () => {
      expect(getWorkspaceItemById('ws-missing' as WorkspaceItemId)).toBeUndefined();
    });

    it('isExporting reflects exporting state', () => {
      expect(isExporting()).toBe(false);
      useWorkspaceStore.getState().setExporting(true);
      expect(isExporting()).toBe(true);
    });
  });
});
