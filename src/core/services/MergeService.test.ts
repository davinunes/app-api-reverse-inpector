import { describe, it, expect } from 'vitest';
import { MergeService } from './MergeService';
import { createMockRequest, createMockWorkspaceItem } from '../../test/factories';
import type { CapturedRequest } from '../models';

describe('MergeService', () => {
  describe('mergeWorkspaceItems', () => {
    it('should merge divergent request payloads into a unified schema', () => {
      const request1 = createMockRequest({
        id: 'req-1',
        response: {
          status: 200,
          statusText: 'OK',
          headers: { 'content-type': 'application/json' },
          body: '{"id":1,"name":"Alice","email":"alice@example.com"}',
          mimeType: 'application/json',
          size: 100
        }
      });
      const request2 = createMockRequest({
        id: 'req-2',
        response: {
          status: 200,
          statusText: 'OK',
          headers: { 'content-type': 'application/json' },
          body: '{"id":2,"name":"Bob","active":true}',
          mimeType: 'application/json',
          size: 80
        }
      });

      const requests: Record<string, CapturedRequest> = {
        'req-1': request1,
        'req-2': request2
      };
      const items = [
        createMockWorkspaceItem({ id: 'ws-1', requestId: 'req-1' }),
        createMockWorkspaceItem({ id: 'ws-2', requestId: 'req-2' })
      ];

      const result = MergeService.mergeWorkspaceItems(items, requests);

      expect(result.itemCount).toBe(2);
      expect(result.responseSchema).not.toBeNull();
      const props = result.responseSchema!.properties!;
      expect(props.email.isOptional).toBe(true);
      expect(props.active.isOptional).toBe(true);
      expect(props.id.type).toBe('integer');
      expect(props.name.type).toBe('string');
    });

    it('should report itemCount and skip workspace items without a captured request', () => {
      const requests: Record<string, CapturedRequest> = {
        'req-1': createMockRequest({ id: 'req-1' })
      };
      const items = [
        createMockWorkspaceItem({ id: 'ws-1', requestId: 'req-1' }),
        createMockWorkspaceItem({ id: 'ws-2', requestId: 'missing-request' })
      ];

      const result = MergeService.mergeWorkspaceItems(items, requests);

      expect(result.itemCount).toBe(1);
      expect(result.responseSchema).not.toBeNull();
    });

    it('should return null schemas for an empty workspace', () => {
      const result = MergeService.mergeWorkspaceItems([], {});

      expect(result.itemCount).toBe(0);
      expect(result.requestSchema).toBeNull();
      expect(result.responseSchema).toBeNull();
    });
  });
});
