import type { AppCommand } from '../commands/CommandContracts';
import type { WorkspaceItem, WorkspaceItemId, RequestId } from '../models';
import { useWorkspaceStore } from '../stores/WorkspaceStore';
import { useCaptureStore } from '../stores/CaptureStore';
import { generateId } from '../utils/id';
import type { IWorkspaceService } from './ServiceContracts';

/**
 * Executes workspace-related commands against the WorkspaceStore.
 *
 * Responsibilities:
 * - Add captured requests to the workspace as documentation items.
 * - Remove, rename and reorder workspace items.
 * - Clear the entire workspace.
 */
export class WorkspaceService implements IWorkspaceService {
  execute(
    command: Extract<AppCommand, { type: 'AddRequestToWorkspace' | 'RemoveFromWorkspace' | 'RenameWorkspaceItem' | 'ReorderWorkspace' | 'ClearWorkspace' }>
  ): void {
    switch (command.type) {
      case 'AddRequestToWorkspace':
        this.addRequestToWorkspace(command.payload.requestId);
        break;
      case 'RemoveFromWorkspace':
        this.removeFromWorkspace(command.payload.itemId);
        break;
      case 'RenameWorkspaceItem':
        this.renameWorkspaceItem(command.payload.itemId, command.payload.title);
        break;
      case 'ReorderWorkspace':
        this.reorderWorkspace(command.payload.sourceIndex, command.payload.destinationIndex);
        break;
      case 'ClearWorkspace':
        this.clearWorkspace();
        break;
    }
  }

  private addRequestToWorkspace(requestId: RequestId): void {
    const request = useCaptureStore.getState().requests[requestId];
    if (!request) {
      console.warn(`[WorkspaceService] Request ${requestId} not found in CaptureStore`);
      return;
    }

    const existingItemIds = useWorkspaceStore.getState().itemIds;
    const existingItems = useWorkspaceStore.getState().items;

    for (const itemId of existingItemIds) {
      if (existingItems[itemId].requestId === requestId) {
        console.warn(`[WorkspaceService] Request ${requestId} already in workspace`);
        return;
      }
    }

    const newItem: WorkspaceItem = {
      id: generateId('ws-') as WorkspaceItemId,
      requestId,
      title: this.generateDefaultTitle(request),
      order: existingItemIds.length
    };

    useWorkspaceStore.getState().addItem(newItem);
  }

  private removeFromWorkspace(itemId: WorkspaceItemId): void {
    useWorkspaceStore.getState().removeItem(itemId);
  }

  private renameWorkspaceItem(itemId: WorkspaceItemId, newTitle: string): void {
    const trimmedTitle = newTitle.trim();
    if (!trimmedTitle) {
      console.warn('[WorkspaceService] Title cannot be empty');
      return;
    }
    useWorkspaceStore.getState().renameItem(itemId, trimmedTitle);
  }

  private reorderWorkspace(sourceIndex: number, destinationIndex: number): void {
    const itemIds = useWorkspaceStore.getState().itemIds;
    if (sourceIndex < 0 || sourceIndex >= itemIds.length) return;
    if (destinationIndex < 0 || destinationIndex >= itemIds.length) return;

    const newItemIds = [...itemIds];
    const [removed] = newItemIds.splice(sourceIndex, 1);
    newItemIds.splice(destinationIndex, 0, removed);

    useWorkspaceStore.getState().reorderItems(newItemIds);
  }

  private clearWorkspace(): void {
    useWorkspaceStore.getState().clearWorkspace();
  }

  private generateDefaultTitle(request: { method: string; url: string }): string {
    try {
      const url = new URL(request.url);
      const path = url.pathname || '/';
      return `${request.method} ${path}`;
    } catch {
      return `${request.method} ${request.url}`;
    }
  }
}
const workspaceService = new WorkspaceService();
export { workspaceService };