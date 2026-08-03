import type { AppCommand } from '../commands/CommandContracts';
import { eventDispatcher } from '../events/EventDispatcher';
import { captureService } from '../services/CaptureService';
import { workspaceService } from '../services/WorkspaceService';
import { SessionService } from '../services/SessionService';
import { MergeService } from '../services/MergeService';
import { useInspectorStore } from '../stores/InspectorStore';
import { useWorkspaceStore } from '../stores/WorkspaceStore';
import { useCaptureStore } from '../stores/CaptureStore';
import { useMergeStore } from '../stores/MergeStore';

type CommandHandler<C extends AppCommand> = (command: C) => void;

/**
 * Routes application commands to their registered handlers.
 *
 * Handlers are registered by command type. Unknown commands produce a warning
 * and exceptions thrown by handlers are contained and logged.
 */
export class CommandBus {
  private handlers: Map<AppCommand['type'], CommandHandler<AppCommand>> = new Map();

  registerHandler<T extends AppCommand['type']>(
    commandType: T,
    handler: CommandHandler<Extract<AppCommand, { type: T }>>
  ): void {
    this.handlers.set(commandType, handler as CommandHandler<AppCommand>);
  }

  dispatch(command: AppCommand): void {
    const handler = this.handlers.get(command.type);
    if (handler) {
      try {
        handler(command);
      } catch (error) {
        console.error(`[CommandBus] Error handling command ${command.type}:`, error);
      }
    } else {
      console.warn(`[CommandBus] No handler for command: ${command.type}`);
    }
  }
}

export const commandBus = new CommandBus();

function setupCommandHandlers(): void {
  commandBus.registerHandler('StartCapture', () => {
    // Tab ID is resolved by background script via chrome.runtime.sendMessage
    // The background script listens for START_CAPTURE message
  });

  commandBus.registerHandler('StopCapture', () => {
    captureService.stopCapture();
  });

  commandBus.registerHandler('PauseCapture', () => {
    captureService.pauseCapture();
  });

  commandBus.registerHandler('ClearSession', () => {
    captureService.clearSession();
  });

  commandBus.registerHandler('AddRequestToWorkspace', (cmd) => {
    workspaceService.execute(cmd);
  });

  commandBus.registerHandler('RemoveFromWorkspace', (cmd) => {
    workspaceService.execute(cmd);
  });

  commandBus.registerHandler('RenameWorkspaceItem', (cmd) => {
    workspaceService.execute(cmd);
  });

  commandBus.registerHandler('ReorderWorkspace', (cmd) => {
    workspaceService.execute(cmd);
  });

  commandBus.registerHandler('ClearWorkspace', (cmd) => {
    workspaceService.execute(cmd);
  });

  commandBus.registerHandler('OpenInspector', (cmd) => {
    useInspectorStore.getState().openInspector(cmd.payload.requestId);
  });

  commandBus.registerHandler('CloseInspector', () => {
    useInspectorStore.getState().closeInspector();
  });

  commandBus.registerHandler('ChangeInspectorTab', (cmd) => {
    useInspectorStore.getState().setActiveTab(cmd.payload.tab);
  });

  commandBus.registerHandler('ExportWorkspace', () => {
    eventDispatcher.dispatch({ type: 'ExportStarted' });
  });

  commandBus.registerHandler('MergeWorkspace', () => {
    const workspace = useWorkspaceStore.getState();
    const capture = useCaptureStore.getState();
    const items = workspace.itemIds.map((id) => workspace.items[id]);
    const result = MergeService.mergeWorkspaceItems(items, capture.requests);
    useMergeStore.getState().openMerge(result);
  });

  commandBus.registerHandler('UpdateSettings', () => {
    eventDispatcher.dispatch({ type: 'SettingsUpdated' });
  });

  commandBus.registerHandler('LoadSession', async (cmd) => {
    await SessionService.loadSessionToCapture(cmd.payload.sessionId);
  });

  commandBus.registerHandler('SaveSession', async (cmd) => {
    await SessionService.saveSession(cmd.payload.name);
  });

  commandBus.registerHandler('DeleteSession', async (cmd) => {
    await SessionService.deleteSession(cmd.payload.sessionId);
  });

  commandBus.registerHandler('RenameSession', async (cmd) => {
    await SessionService.renameSession(cmd.payload.sessionId, cmd.payload.name);
  });
}

setupCommandHandlers();

export function sendCommand(command: AppCommand): void {
  commandBus.dispatch(command);
}