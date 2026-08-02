import { describe, it, expect, vi, beforeEach } from 'vitest';
import { workspaceService } from './WorkspaceService';
import { useWorkspaceStore, getAllWorkspaceItems } from '../stores/WorkspaceStore';
import { useCaptureStore } from '../stores/CaptureStore';
import type { HttpMethod } from '../models';
import { createMockRequest } from '../../test/factories';

describe('WorkspaceService', () => {
  beforeEach(() => {
    useWorkspaceStore.setState({ items: {}, itemIds: [], isExporting: false });
    useCaptureStore.setState({ status: 'idle', requests: {}, requestIds: [], totalSizeCaptured: 0 });
    vi.clearAllMocks();
  });

  const addCaptureRequest = (id: string, url: string, method: HttpMethod = 'GET') => {
    useCaptureStore.getState().addRequest(createMockRequest({ id, url, method }));
  };

  describe('AddRequestToWorkspace', () => {
    it('should add a request to the workspace', () => {
      addCaptureRequest('req-1', 'https://api.example.com/users');

      workspaceService.execute({ type: 'AddRequestToWorkspace', payload: { requestId: 'req-1' } });

      const items = getAllWorkspaceItems();
      expect(items).toHaveLength(1);
      expect(items[0].requestId).toBe('req-1');
    });

    it('should generate a default title from method and path', () => {
      addCaptureRequest('req-1', 'https://api.example.com/users');

      workspaceService.execute({ type: 'AddRequestToWorkspace', payload: { requestId: 'req-1' } });

      expect(getAllWorkspaceItems()[0].title).toBe('GET /users');
    });

    it('should fall back to raw url when it is invalid', () => {
      addCaptureRequest('req-1', 'not-a-valid-url');

      workspaceService.execute({ type: 'AddRequestToWorkspace', payload: { requestId: 'req-1' } });

      expect(getAllWorkspaceItems()[0].title).toBe('GET not-a-valid-url');
    });

    it('should warn and skip if request is not found', () => {
      workspaceService.execute({ type: 'AddRequestToWorkspace', payload: { requestId: 'req-missing' } });

      expect(getAllWorkspaceItems()).toHaveLength(0);
      expect(console.warn).toHaveBeenCalled();
    });

    it('should not add the same request twice', () => {
      addCaptureRequest('req-1', 'https://api.example.com/users');
      workspaceService.execute({ type: 'AddRequestToWorkspace', payload: { requestId: 'req-1' } });
      workspaceService.execute({ type: 'AddRequestToWorkspace', payload: { requestId: 'req-1' } });

      expect(getAllWorkspaceItems()).toHaveLength(1);
      expect(console.warn).toHaveBeenCalled();
    });
  });

  describe('RemoveFromWorkspace', () => {
    it('should remove an item from the workspace', () => {
      addCaptureRequest('req-1', 'https://api.example.com/users');
      workspaceService.execute({ type: 'AddRequestToWorkspace', payload: { requestId: 'req-1' } });
      const itemId = getAllWorkspaceItems()[0].id;

      workspaceService.execute({ type: 'RemoveFromWorkspace', payload: { itemId } });

      expect(getAllWorkspaceItems()).toHaveLength(0);
    });
  });

  describe('RenameWorkspaceItem', () => {
    it('should rename an item with trimmed title', () => {
      addCaptureRequest('req-1', 'https://api.example.com/users');
      workspaceService.execute({ type: 'AddRequestToWorkspace', payload: { requestId: 'req-1' } });
      const itemId = getAllWorkspaceItems()[0].id;

      workspaceService.execute({ type: 'RenameWorkspaceItem', payload: { itemId, title: '  Novo título  ' } });

      expect(getAllWorkspaceItems()[0].title).toBe('Novo título');
    });

    it('should warn and skip if title is empty', () => {
      addCaptureRequest('req-1', 'https://api.example.com/users');
      workspaceService.execute({ type: 'AddRequestToWorkspace', payload: { requestId: 'req-1' } });
      const itemId = getAllWorkspaceItems()[0].id;

      workspaceService.execute({ type: 'RenameWorkspaceItem', payload: { itemId, title: '   ' } });

      expect(getAllWorkspaceItems()[0].title).toBe('GET /users');
      expect(console.warn).toHaveBeenCalled();
    });
  });

  describe('ReorderWorkspace', () => {
    it('should reorder items', () => {
      addCaptureRequest('req-1', 'https://api.example.com/users');
      addCaptureRequest('req-2', 'https://api.example.com/posts');
      workspaceService.execute({ type: 'AddRequestToWorkspace', payload: { requestId: 'req-1' } });
      workspaceService.execute({ type: 'AddRequestToWorkspace', payload: { requestId: 'req-2' } });

      workspaceService.execute({ type: 'ReorderWorkspace', payload: { sourceIndex: 1, destinationIndex: 0 } });

      expect(getAllWorkspaceItems().map(i => i.requestId)).toEqual(['req-2', 'req-1']);
    });

    it('should ignore out of range source index', () => {
      addCaptureRequest('req-1', 'https://api.example.com/users');
      workspaceService.execute({ type: 'AddRequestToWorkspace', payload: { requestId: 'req-1' } });

      workspaceService.execute({ type: 'ReorderWorkspace', payload: { sourceIndex: 5, destinationIndex: 0 } });

      expect(getAllWorkspaceItems()).toHaveLength(1);
    });

    it('should ignore out of range destination index', () => {
      addCaptureRequest('req-1', 'https://api.example.com/users');
      workspaceService.execute({ type: 'AddRequestToWorkspace', payload: { requestId: 'req-1' } });

      workspaceService.execute({ type: 'ReorderWorkspace', payload: { sourceIndex: 0, destinationIndex: 9 } });

      expect(getAllWorkspaceItems()).toHaveLength(1);
    });
  });

  describe('ClearWorkspace', () => {
    it('should clear the workspace', () => {
      addCaptureRequest('req-1', 'https://api.example.com/users');
      workspaceService.execute({ type: 'AddRequestToWorkspace', payload: { requestId: 'req-1' } });

      workspaceService.execute({ type: 'ClearWorkspace' });

      expect(getAllWorkspaceItems()).toHaveLength(0);
    });
  });
});
