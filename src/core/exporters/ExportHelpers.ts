import type { WorkspaceStoreState, CaptureStoreState, SettingsStoreState } from '../stores/StoreContracts';
import type { CapturedRequest, WorkspaceItem } from '../models';

export function getWorkspaceItemsWithRequests(
  workspace: WorkspaceStoreState,
  captureStore: CaptureStoreState
): Array<{ item: WorkspaceItem; request: CapturedRequest }> {
  return workspace.itemIds
    .map(itemId => {
      const item = workspace.items[itemId];
      const request = captureStore.requests[item.requestId];
      return request ? { item, request } : null;
    })
    .filter((v): v is { item: WorkspaceItem; request: CapturedRequest } => v !== null);
}

export function sanitizeHeadersForExport(
  headers: Record<string, string>,
  settings: SettingsStoreState
): Record<string, string> {
  const sanitized: Record<string, string> = {};
  const sensitivePatterns = [
    /authorization/i,
    /cookie/i,
    /password/i,
    /secret/i,
    /token/i,
    /api[_-]?key/i,
    /access[_-]?token/i,
    /refresh[_-]?token/i,
    /auth[_-]?token/i,
    /bearer/i,
    /x[_-]?csrf[_-]?token/i,
    /x[_-]?xsrf[_-]?token/i
  ];

  for (const [key, value] of Object.entries(headers)) {
    const lowerKey = key.toLowerCase();

    if (settings.hideAuthorization && lowerKey === 'authorization') {
      sanitized[key] = 'Bearer <SANITIZED>';
      continue;
    }

    if (settings.hideCookies && (lowerKey === 'cookie' || lowerKey === 'set-cookie')) {
      sanitized[key] = '<SANITIZED>';
      continue;
    }

    const isSensitive = sensitivePatterns.some(pattern => pattern.test(key));
    if (isSensitive) {
      sanitized[key] = '<SANITIZED>';
      continue;
    }

    sanitized[key] = value;
  }

  return sanitized;
}

export function escapeForShell(value: string): string {
  // Escape single quotes by ending the quote, adding escaped quote, and restarting
  return "'" + value.replace(/'/g, "'\\''") + "'";
}

export function buildQueryString(params: Array<{ name: string; value: string }>): string {
  if (params.length === 0) return '';
  return '?' + params.map(p => `${encodeURIComponent(p.name)}=${encodeURIComponent(p.value)}`).join('&');
}
