import { describe, it, expect, vi, beforeEach } from 'vitest';
import {
  useInspectorStore,
  getActiveRequestId,
  getActiveTab,
  isInspectorOpen,
  getExpandedSections,
  getScrollPosition,
  getLocalFilter,
  getViewMode
} from './InspectorStore';
import { eventDispatcher } from '../events/EventDispatcher';

describe('InspectorStore', () => {
  beforeEach(() => {
    useInspectorStore.setState({
      activeRequestId: null,
      activeTab: 'overview',
      isInspectorOpen: false,
      expandedSections: {
        requestHeaders: true,
        requestQueryParams: true,
        requestPathParams: true,
        requestBody: true,
        responseHeaders: true,
        responseBody: true
      },
      scrollPosition: 0,
      localFilter: '',
      viewMode: 'formatted'
    });
    vi.clearAllMocks();
    eventDispatcher.clear();
  });

  describe('openInspector', () => {
    it('should open the inspector for a request', () => {
      useInspectorStore.getState().openInspector('req-1');

      expect(isInspectorOpen()).toBe(true);
      expect(getActiveRequestId()).toBe('req-1');
      expect(getActiveTab()).toBe('overview');
      expect(getScrollPosition()).toBe(0);
      expect(getLocalFilter()).toBe('');
    });

    it('should dispatch InspectorOpened event', () => {
      const listener = vi.fn();
      eventDispatcher.subscribe(listener);

      useInspectorStore.getState().openInspector('req-1');

      expect(listener).toHaveBeenCalledWith({
        type: 'InspectorOpened',
        payload: { requestId: 'req-1' }
      });
    });
  });

  describe('closeInspector', () => {
    it('should close the inspector and reset state', () => {
      useInspectorStore.getState().openInspector('req-1');
      useInspectorStore.getState().setActiveTab('response');

      useInspectorStore.getState().closeInspector();

      expect(isInspectorOpen()).toBe(false);
      expect(getActiveRequestId()).toBeNull();
      expect(getActiveTab()).toBe('overview');
    });

    it('should dispatch InspectorClosed event', () => {
      const listener = vi.fn();
      eventDispatcher.subscribe(listener);

      useInspectorStore.getState().closeInspector();

      expect(listener).toHaveBeenCalledWith({ type: 'InspectorClosed' });
    });
  });

  describe('setActiveTab', () => {
    it('should change the active tab and reset scroll', () => {
      useInspectorStore.getState().setScrollPosition(42);
      useInspectorStore.getState().setActiveTab('request');

      expect(getActiveTab()).toBe('request');
      expect(getScrollPosition()).toBe(0);
    });

    it('should dispatch InspectorTabChanged event', () => {
      const listener = vi.fn();
      eventDispatcher.subscribe(listener);

      useInspectorStore.getState().setActiveTab('raw');

      expect(listener).toHaveBeenCalledWith({
        type: 'InspectorTabChanged',
        payload: { tab: 'raw' }
      });
    });
  });

  describe('section expansion', () => {
    it('should toggle a section expansion', () => {
      useInspectorStore.getState().setRequestSectionExpanded('requestBody', false);
      expect(getExpandedSections().requestBody).toBe(false);

      useInspectorStore.getState().setRequestSectionExpanded('requestBody', true);
      expect(getExpandedSections().requestBody).toBe(true);
    });
  });

  describe('scroll and filter', () => {
    it('should store scroll position', () => {
      useInspectorStore.getState().setScrollPosition(123);
      expect(getScrollPosition()).toBe(123);
    });

    it('should store local filter', () => {
      useInspectorStore.getState().setLocalFilter('users');
      expect(getLocalFilter()).toBe('users');
    });
  });

  describe('view mode', () => {
    it('should store view mode', () => {
      useInspectorStore.getState().setViewMode('raw');
      expect(getViewMode()).toBe('raw');
    });
  });
});
