import type { AppCommand } from '../commands/CommandContracts';
import { eventDispatcher } from '../events/EventDispatcher';
import { captureService } from '../services/CaptureService';
import { workspaceService } from '../services/WorkspaceService';
import { SessionService } from '../services/SessionService';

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
    eventDispatcher.dispatch({ type: 'InspectorOpened', payload: { requestId: cmd.payload.requestId } });
  });

  commandBus.registerHandler('CloseInspector', () => {
    eventDispatcher.dispatch({ type: 'InspectorClosed' });
  });

  commandBus.registerHandler('ChangeInspectorTab', (cmd) => {
    eventDispatcher.dispatch({ type: 'InspectorTabChanged', payload: { tab: cmd.payload.tab } });
  });

  commandBus.registerHandler('ExportWorkspace', () => {
    eventDispatcher.dispatch({ type: 'ExportStarted' });
  });

  commandBus.registerHandler('UpdateSettings', () => {
    eventDispatcher.dispatch({ type: 'SettingsUpdated' });
  });

  commandBus.registerHandler('LoadSession', async (cmd) => {
    await SessionService.loadSessionToCapture(cmd.payload.sessionId);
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