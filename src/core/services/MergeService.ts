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
  firstStartTime?: number;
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
      const startTime = request.timing?.startTime;

      const sanitized = SanitizerService.sanitizeRequest(request, settings);
      const existing = groups.get(key);
      if (existing) {
        existing.sanitized.push(sanitized);
        if (startTime !== undefined && existing.firstStartTime === undefined) {
          existing.firstStartTime = startTime;
        } else if (startTime !== undefined && existing.firstStartTime !== undefined) {
          existing.firstStartTime = Math.min(existing.firstStartTime, startTime);
        }
      } else {
        groups.set(key, {
          method,
          path,
          url: request.url,
          sanitized: [sanitized],
          firstStartTime: startTime
        });
      }
    }

    const rawGroupResults = Array.from(groups.values()).map((group) => {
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
        responseHeaders: merged.responseHeaders,
        firstStartTime: group.firstStartTime
      };
    });

    // Assign call_order: the endpoint whose first call happened earlier gets a
    // lower number (1 = called first). Groups without timing info sort last.
    const ordered = rawGroupResults
      .slice()
      .sort((a, b) => (a.firstStartTime ?? Infinity) - (b.firstStartTime ?? Infinity));
    const callOrderByIndex: Record<string, number> = {};
    ordered.forEach((group, index) => {
      callOrderByIndex[`${group.method} ${group.path}`] = index + 1;
    });

    const groupResults: MergeEndpointGroup[] = rawGroupResults.map((group) => ({
      ...group,
      call_order: callOrderByIndex[`${group.method} ${group.path}`]
    }));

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
