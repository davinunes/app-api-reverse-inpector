import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { captureService } from './CaptureService';
import { useCaptureStore } from '../stores/CaptureStore';

describe('CaptureService', () => {
  beforeEach(() => {
    useCaptureStore.setState({
      status: 'idle',
      requests: {},
      requestIds: [],
      totalSizeCaptured: 0
    });
    vi.clearAllMocks();
  });

  afterEach(async () => {
    await captureService.stopCapture();
  });

  describe('startCapture', () => {
    it('should attach to debugger and enable network', async () => {
      await captureService.startCapture(123);

      expect(chrome.debugger.attach).toHaveBeenCalledWith({ tabId: 123 }, '1.3');
      expect(chrome.debugger.sendCommand).toHaveBeenCalledWith(
        { tabId: 123 },
        'Network.enable'
      );
      expect(captureService.getStatus()).toBe('capturing');
    });

    it('should not attach twice to the same tab', async () => {
      await captureService.startCapture(123);
      await captureService.startCapture(123);

      expect(chrome.debugger.attach).toHaveBeenCalledTimes(1);
    });

    it('should detach from previous tab before attaching to new one', async () => {
      await captureService.startCapture(123);
      await captureService.startCapture(456);

      expect(chrome.debugger.detach).toHaveBeenCalledWith({ tabId: 123 });
      expect(chrome.debugger.attach).toHaveBeenCalledWith({ tabId: 456 }, '1.3');
    });
  });

  describe('stopCapture', () => {
    it('should detach from debugger and clear state', async () => {
      await captureService.startCapture(123);
      await captureService.stopCapture();

      expect(chrome.debugger.detach).toHaveBeenCalledWith({ tabId: 123 });
      expect(captureService.getStatus()).toBe('stopped');
      expect(captureService.getTargetTabId()).toBeNull();
    });

    it('should clear pending requests and responses', async () => {
      await captureService.startCapture(123);
      captureService.clearSession();
      await captureService.stopCapture();

      expect(captureService.getTargetTabId()).toBeNull();
    });
  });

  describe('pauseCapture', () => {
    it('should disable network and set status to paused', async () => {
      await captureService.startCapture(123);
      await captureService.pauseCapture();

      expect(chrome.debugger.sendCommand).toHaveBeenCalledWith(
        { tabId: 123 },
        'Network.disable',
        undefined
      );
      expect(captureService.getStatus()).toBe('paused');
    });

    it('should not pause if not capturing', async () => {
      await captureService.pauseCapture();
      expect(captureService.getStatus()).toBe('idle');
    });
  });

  describe('clearSession', () => {
    it('should clear all captured requests', async () => {
      await captureService.startCapture(123);
      captureService.clearSession();

      expect(useCaptureStore.getState().requests).toEqual({});
      expect(useCaptureStore.getState().requestIds).toEqual([]);
    });
  });
});

describe('CaptureService - Event Handling', () => {
  let eventHandler: (source: chrome.debugger.Debuggee, method: string, params: unknown) => void;

  beforeEach(() => {
    vi.clearAllMocks();
    useCaptureStore.setState({
      status: 'idle',
      requests: {},
      requestIds: [],
      totalSizeCaptured: 0
    });

    (chrome.debugger.onEvent.addListener as unknown as ReturnType<typeof vi.fn>).mockImplementation((handler) => {
      eventHandler = handler;
    });
  });

  afterEach(async () => {
    await captureService.stopCapture();
  });

  it('should handle requestWillBeSent event', async () => {
    await captureService.startCapture(123);

    const requestEvent = {
      requestId: 'req-1',
      request: {
        url: 'https://api.example.com/users',
        method: 'GET',
        headers: { 'content-type': 'application/json' },
        postData: undefined,
        mimeType: 'application/json'
      },
      timestamp: 1.5,
      wallTime: 1.5
    };

    eventHandler({ tabId: 123 }, 'Network.requestWillBeSent', requestEvent);

    const requests = useCaptureStore.getState().requests;
    expect(requests['req-1']).toBeDefined();
    expect(requests['req-1'].method).toBe('GET');
    expect(requests['req-1'].url).toBe('https://api.example.com/users');
    expect(requests['req-1'].status).toBe('pending');
  });

  it('should handle responseReceived event', async () => {
    await captureService.startCapture(123);

    const requestEvent = {
      requestId: 'req-1',
      request: {
        url: 'https://api.example.com/users',
        method: 'GET',
        headers: {},
        mimeType: 'application/json'
      },
      timestamp: 1.5
    };

    eventHandler({ tabId: 123 }, 'Network.requestWillBeSent', requestEvent);

    const responseEvent = {
      requestId: 'req-1',
      response: {
        url: 'https://api.example.com/users',
        status: 200,
        statusText: 'OK',
        headers: { 'content-type': 'application/json' },
        mimeType: 'application/json',
        fromDiskCache: false,
        fromServiceWorker: false,
        encodedDataLength: 25
      },
      timestamp: 1.6
    };

    eventHandler({ tabId: 123 }, 'Network.responseReceived', responseEvent);

    expect(useCaptureStore.getState().requests['req-1'].status).toBe('pending');
  });

  it('should handle loadingFinished event and complete request', async () => {
    await captureService.startCapture(123);

    const requestEvent = {
      requestId: 'req-1',
      request: {
        url: 'https://api.example.com/users',
        method: 'GET',
        headers: {},
        mimeType: 'application/json'
      },
      timestamp: 1.5
    };

    eventHandler({ tabId: 123 }, 'Network.requestWillBeSent', requestEvent);

    const responseEvent = {
      requestId: 'req-1',
      response: {
        url: 'https://api.example.com/users',
        status: 200,
        statusText: 'OK',
        headers: { 'content-type': 'application/json' },
        mimeType: 'application/json',
        fromDiskCache: false,
        fromServiceWorker: false,
        encodedDataLength: 25
      },
      timestamp: 1.6
    };

    eventHandler({ tabId: 123 }, 'Network.responseReceived', responseEvent);

    const finishedEvent = {
      requestId: 'req-1',
      timestamp: 1.7,
      encodedDataLength: 25
    };

    eventHandler({ tabId: 123 }, 'Network.loadingFinished', finishedEvent);

    const request = useCaptureStore.getState().requests['req-1'];
    expect(request.status).toBe('completed');
    expect(request.response).toBeDefined();
    expect(request.response?.status).toBe(200);
    expect(request.timing.duration).toBeGreaterThan(0);
  });

  it('should fetch and attach the response body on loadingFinished', async () => {
    await captureService.startCapture(123);

    (chrome.debugger.sendCommand as unknown as ReturnType<typeof vi.fn>).mockImplementation(
      (_target: unknown, method: string) => {
        if (method === 'Network.getResponseBody') {
          return Promise.resolve({ body: '{"name":"John"}', base64Encoded: false });
        }
        return Promise.resolve(undefined);
      }
    );

    const requestEvent = {
      requestId: 'req-1',
      request: {
        url: 'https://api.example.com/users',
        method: 'GET',
        headers: {},
        mimeType: 'application/json'
      },
      timestamp: 1.5
    };
    eventHandler({ tabId: 123 }, 'Network.requestWillBeSent', requestEvent);

    const responseEvent = {
      requestId: 'req-1',
      response: {
        url: 'https://api.example.com/users',
        status: 200,
        statusText: 'OK',
        headers: { 'content-type': 'application/json' },
        mimeType: 'application/json',
        fromDiskCache: false,
        fromServiceWorker: false,
        encodedDataLength: 25
      },
      timestamp: 1.6
    };
    eventHandler({ tabId: 123 }, 'Network.responseReceived', responseEvent);

    const finishedEvent = {
      requestId: 'req-1',
      timestamp: 1.7,
      encodedDataLength: 25
    };
    eventHandler({ tabId: 123 }, 'Network.loadingFinished', finishedEvent);

    await vi.waitFor(() => {
      const request = useCaptureStore.getState().requests['req-1'];
      expect(request.response?.body).toBe('{"name":"John"}');
    });
    expect(chrome.debugger.sendCommand).toHaveBeenCalledWith(
      { tabId: 123 },
      'Network.getResponseBody',
      { requestId: 'req-1' }
    );
  });

  it('should decode base64 response bodies', async () => {
    await captureService.startCapture(123);

    (chrome.debugger.sendCommand as unknown as ReturnType<typeof vi.fn>).mockImplementation(
      (_target: unknown, method: string) => {
        if (method === 'Network.getResponseBody') {
          return Promise.resolve({ body: btoa('{"ok":true}'), base64Encoded: true });
        }
        return Promise.resolve(undefined);
      }
    );

    const requestEvent = {
      requestId: 'req-1',
      request: {
        url: 'https://api.example.com/data',
        method: 'GET',
        headers: {},
        mimeType: 'application/json'
      },
      timestamp: 1.5
    };
    eventHandler({ tabId: 123 }, 'Network.requestWillBeSent', requestEvent);

    const responseEvent = {
      requestId: 'req-1',
      response: {
        url: 'https://api.example.com/data',
        status: 200,
        statusText: 'OK',
        headers: { 'content-type': 'application/json' },
        mimeType: 'application/json',
        fromDiskCache: false,
        fromServiceWorker: false,
        encodedDataLength: 25
      },
      timestamp: 1.6
    };
    eventHandler({ tabId: 123 }, 'Network.responseReceived', responseEvent);

    const finishedEvent = {
      requestId: 'req-1',
      timestamp: 1.7,
      encodedDataLength: 25
    };
    eventHandler({ tabId: 123 }, 'Network.loadingFinished', finishedEvent);

    await vi.waitFor(() => {
      const request = useCaptureStore.getState().requests['req-1'];
      expect(request.response?.body).toBe('{"ok":true}');
    });
  });

  it('should extract query parameters from the request url', async () => {
    await captureService.startCapture(123);

    const requestEvent = {
      requestId: 'req-1',
      request: {
        url: 'https://api.example.com/search?q=hello&limit=10',
        method: 'GET',
        headers: {},
        mimeType: 'application/json'
      },
      timestamp: 1.5
    };

    eventHandler({ tabId: 123 }, 'Network.requestWillBeSent', requestEvent);

    const request = useCaptureStore.getState().requests['req-1'];
    expect(request.request.queryParameters).toEqual([
      { name: 'q', value: 'hello' },
      { name: 'limit', value: '10' }
    ]);
  });

  it('should handle loadingFailed event', async () => {
    await captureService.startCapture(123);

    const requestEvent = {
      requestId: 'req-1',
      request: {
        url: 'https://api.example.com/users',
        method: 'GET',
        headers: {},
        mimeType: 'application/json'
      },
      timestamp: 1.5
    };

    eventHandler({ tabId: 123 }, 'Network.requestWillBeSent', requestEvent);

    const failedEvent = {
      requestId: 'req-1',
      timestamp: 1.6,
      errorText: 'Connection refused',
      canceled: false
    };

    eventHandler({ tabId: 123 }, 'Network.loadingFailed', failedEvent);

    const request = useCaptureStore.getState().requests['req-1'];
    expect(request.status).toBe('failed');
    expect(request.error).toBe('Connection refused');
  });

  it('should ignore events from different tabs', async () => {
    await captureService.startCapture(123);

    const requestEvent = {
      requestId: 'req-1',
      request: {
        url: 'https://api.example.com/users',
        method: 'GET',
        headers: {},
        mimeType: 'application/json'
      },
      timestamp: 1.5
    };

    eventHandler({ tabId: 456 }, 'Network.requestWillBeSent', requestEvent);

    expect(useCaptureStore.getState().requests).toEqual({});
  });

  it('should capture XHR and Fetch requests', async () => {
    await captureService.startCapture(123);

    const xhrEvent = {
      requestId: 'req-1',
      request: {
        url: 'https://api.example.com/users',
        method: 'GET',
        headers: {},
        mimeType: 'application/json'
      },
      type: 'XHR',
      timestamp: 1.5
    };

    const fetchEvent = {
      requestId: 'req-2',
      request: {
        url: 'https://api.example.com/posts',
        method: 'POST',
        headers: {},
        mimeType: 'application/json'
      },
      type: 'Fetch',
      timestamp: 1.6
    };

    eventHandler({ tabId: 123 }, 'Network.requestWillBeSent', xhrEvent);
    eventHandler({ tabId: 123 }, 'Network.requestWillBeSent', fetchEvent);

    expect(useCaptureStore.getState().requests['req-1']).toBeDefined();
    expect(useCaptureStore.getState().requests['req-2']).toBeDefined();
  });

  it('should ignore non-API resources like images, scripts and stylesheets', async () => {
    await captureService.startCapture(123);

    const imageEvent = {
      requestId: 'img-1',
      request: { url: 'https://example.com/logo.png', method: 'GET', headers: {}, mimeType: 'image/png' },
      type: 'Image',
      timestamp: 1.5
    };
    const scriptEvent = {
      requestId: 'js-1',
      request: { url: 'https://example.com/app.js', method: 'GET', headers: {}, mimeType: 'text/javascript' },
      type: 'Script',
      timestamp: 1.6
    };
    const cssEvent = {
      requestId: 'css-1',
      request: { url: 'https://example.com/style.css', method: 'GET', headers: {}, mimeType: 'text/css' },
      type: 'Stylesheet',
      timestamp: 1.7
    };

    eventHandler({ tabId: 123 }, 'Network.requestWillBeSent', imageEvent);
    eventHandler({ tabId: 123 }, 'Network.requestWillBeSent', scriptEvent);
    eventHandler({ tabId: 123 }, 'Network.requestWillBeSent', cssEvent);

    expect(useCaptureStore.getState().requests).toEqual({});
  });

  it('should fall back to capturing requests without a resource type', async () => {
    await captureService.startCapture(123);

    const requestEvent = {
      requestId: 'req-1',
      request: {
        url: 'https://api.example.com/users',
        method: 'GET',
        headers: {},
        mimeType: 'application/json'
      },
      timestamp: 1.5
    };

    eventHandler({ tabId: 123 }, 'Network.requestWillBeSent', requestEvent);

    expect(useCaptureStore.getState().requests['req-1']).toBeDefined();
  });
});