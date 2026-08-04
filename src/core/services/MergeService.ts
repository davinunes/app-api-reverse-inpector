import type { CapturedRequest, WorkspaceItem } from '../models';
import type { MergeEndpointGroup, MergeResult, SettingsStoreState } from '../stores/StoreContracts';
import type { SanitizedRequest } from '../schema/SchemaModels';
import { SanitizerService } from '../sanitizer/SanitizerService';

export const DEFAULT_MERGE_SETTINGS: SettingsStoreState = {
  theme: 'system',
  autoGroupRequests: false,
  hideAuthorization: true,
  hideCookies: true,
  ignoredDomains: []
};

interface PendingGroup {
  method: string;
  path: string;
  url: string;
  sanitized: SanitizedRequest[];
}

/**
 * Runs the workspace merge engine: groups workspace requests by method + path
 * and unifies their request/response schemas per group.
 *
 * Uses `SanitizerService.mergeSchemas` (spec section 6.7) so divergent
 * payloads are reflected as optional (`?`) fields and type conflicts as
 * `unknown`.
 */
export class MergeService {
  static mergeWorkspaceItems(
    workspaceItems: readonly WorkspaceItem[],
    requests: Readonly<Record<string, CapturedRequest>>,
    settings: SettingsStoreState = DEFAULT_MERGE_SETTINGS
  ): MergeResult {
    const groups = new Map<string, PendingGroup>();
    let itemCount = 0;

    for (const item of workspaceItems) {
      const request = requests[item.requestId];
      if (!request) {
        continue;
      }

      itemCount++;
      const method = request.method;
      const path = normalizePath(getPathKey(request.url));
      const key = `${method} ${path}`;

      const sanitized = SanitizerService.sanitizeRequest(request, settings);
      const existing = groups.get(key);
      if (existing) {
        existing.sanitized.push(sanitized);
      } else {
        groups.set(key, { method, path, url: request.url, sanitized: [sanitized] });
      }
    }

    const groupResults: MergeEndpointGroup[] = Array.from(groups.values()).map((group) => {
      const merged = SanitizerService.mergeSanitizedRequests(group.sanitized);
      return {
        method: group.method,
        path: group.path,
        url: group.url,
        itemCount: group.sanitized.length,
        requestSchema: merged.requestSchema ?? null,
        responseSchema: merged.responseSchema ?? null,
        headers: merged.sanitizedHeaders,
        requestHeaders: merged.requestHeaders,
        responseHeaders: merged.responseHeaders
      };
    });

    return {
      groups: groupResults,
      itemCount,
      groupCount: groupResults.length
    };
  }
}

function getPathKey(url: string): string {
  try {
    const { pathname } = new URL(url);
    return pathname.length > 1 && pathname.endsWith('/') ? pathname.slice(0, -1) : pathname;
  } catch {
    return url;
  }
}

function normalizePath(pathname: string): string {
  return pathname
    .split('/')
    .map((segment) =>
      /^\d+$/.test(segment) || /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(segment)
        ? ':id'
        : segment
    )
    .join('/');
}
