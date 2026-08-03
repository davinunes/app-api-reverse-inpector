import type { CapturedRequest, WorkspaceItem } from '../models';
import type { MergeResult, SettingsStoreState } from '../stores/StoreContracts';
import { SanitizerService } from '../sanitizer/SanitizerService';

export const DEFAULT_MERGE_SETTINGS: SettingsStoreState = {
  theme: 'system',
  autoGroupRequests: false,
  hideAuthorization: true,
  hideCookies: true,
  ignoredDomains: []
};

/**
 * Runs the workspace merge engine: sanitizes every workspace request and
 * unifies their request/response schemas into a single representative view.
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
    const sanitized = workspaceItems
      .map((item) => requests[item.requestId])
      .filter((req): req is CapturedRequest => Boolean(req))
      .map((req) => SanitizerService.sanitizeRequest(req, settings));

    const merged = SanitizerService.mergeSanitizedRequests(sanitized);

    return {
      requestSchema: merged.requestSchema ?? null,
      responseSchema: merged.responseSchema ?? null,
      itemCount: sanitized.length,
      headers: merged.sanitizedHeaders
    };
  }
}
