import { describe, it, expect } from 'vitest';
import { MergeService } from './MergeService';
import { createMockRequest, createMockWorkspaceItem } from '../../test/factories';
import type { CapturedRequest } from '../models';

describe('MergeService', () => {
  describe('mergeWorkspaceItems', () => {
    it('should group requests by method and path and merge divergent payloads', () => {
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
      expect(result.groupCount).toBe(1);
      const group = result.groups[0];
      expect(group.method).toBe('GET');
      expect(group.path).toBe('/users');
      expect(group.itemCount).toBe(2);

      const props = group.responseSchema!.properties!;
      expect(props.email.isOptional).toBe(true);
      expect(props.active.isOptional).toBe(true);
      expect(props.id.type).toBe('integer');
      expect(props.name.type).toBe('string');
    });

    it('should create a separate group per method and path', () => {
      const getUsers = createMockRequest({
        id: 'req-1',
        response: {
          status: 200,
          statusText: 'OK',
          headers: { 'content-type': 'application/json' },
          body: '{"name":"Alice"}',
          mimeType: 'application/json',
          size: 50
        }
      });
      const postUsers = createMockRequest({
        id: 'req-2',
        method: 'POST',
        url: 'https://api.example.com/users',
        request: {
          headers: { 'content-type': 'application/json' },
          body: '{"name":"Bob"}',
          mimeType: 'application/json',
          size: 20
        },
        response: {
          status: 201,
          statusText: 'Created',
          headers: { 'content-type': 'application/json' },
          body: '{"id":2,"name":"Bob"}',
          mimeType: 'application/json',
          size: 50
        }
      });

      const requests: Record<string, CapturedRequest> = {
        'req-1': getUsers,
        'req-2': postUsers
      };
      const items = [
        createMockWorkspaceItem({ id: 'ws-1', requestId: 'req-1' }),
        createMockWorkspaceItem({ id: 'ws-2', requestId: 'req-2' })
      ];

      const result = MergeService.mergeWorkspaceItems(items, requests);

      expect(result.groupCount).toBe(2);
      const methods = result.groups.map((g) => g.method).sort();
      expect(methods).toEqual(['GET', 'POST']);
    });

    it('should collapse requests whose path segments differ only by id', () => {
      const request1 = createMockRequest({
        id: 'req-1',
        url: 'https://api.example.com/users/123',
        response: {
          status: 200,
          statusText: 'OK',
          headers: { 'content-type': 'application/json' },
          body: '{"id":123}',
          mimeType: 'application/json',
          size: 50
        }
      });
      const request2 = createMockRequest({
        id: 'req-2',
        url: 'https://api.example.com/users/456',
        response: {
          status: 200,
          statusText: 'OK',
          headers: { 'content-type': 'application/json' },
          body: '{"id":456}',
          mimeType: 'application/json',
          size: 50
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

      expect(result.groupCount).toBe(1);
      expect(result.groups[0].path).toBe('/users/:id');
      expect(result.groups[0].itemCount).toBe(2);
      expect(result.groups[0].firstStartTime).toBe(1000);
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
      expect(result.groupCount).toBe(1);
    });

    it('should return no groups for an empty workspace', () => {
      const result = MergeService.mergeWorkspaceItems([], {});

      expect(result.itemCount).toBe(0);
      expect(result.groupCount).toBe(0);
      expect(result.groups).toEqual([]);
    });
  });
});
