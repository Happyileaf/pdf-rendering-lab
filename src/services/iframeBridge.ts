/**
 * IframeBridge: Manages isolated communication with a Renderer Runtime iframe via MessageChannel.
 * Implements request-response tracking, logging, sync scroll, and lifecycle isolation.
 */

import {
  IframeAction,
  IframeMessageRequest,
  IframeMessageResponse,
  LogEntry,
  RenderMetrics,
} from '../types/renderer';

export interface IframeBridgeCallbacks {
  onLog: (log: LogEntry) => void;
  onScroll: (scrollData: { scrollX: number; scrollY: number; maxScrollX: number; maxScrollY: number }) => void;
  onStatusChange?: (status: string) => void;
}

export class IframeBridge {
  private instanceId: string;
  private iframe: HTMLIFrameElement;
  private channel: MessageChannel | null = null;
  private isConnected: boolean = false;
  private pendingRequests: Map<
    string,
    {
      resolve: (res: IframeMessageResponse) => void;
      reject: (err: Error) => void;
      timeoutId: any;
      action: IframeAction;
    }
  > = new Map();
  private callbacks: IframeBridgeCallbacks;

  private handshakeResolve: (() => void) | null = null;
  private handshakeCleanup: (() => void) | null = null;

  constructor(instanceId: string, iframe: HTMLIFrameElement, callbacks: IframeBridgeCallbacks) {
    this.instanceId = instanceId;
    this.iframe = iframe;
    this.callbacks = callbacks;
  }

  public initConnection(): Promise<void> {
    return new Promise((resolve, reject) => {
      try {
        this.channel = new MessageChannel();
        const port1 = this.channel.port1;
        let settled = false;

        const finishHandshake = () => {
          if (settled) return;
          settled = true;
          this.isConnected = true;
          if (this.handshakeCleanup) {
            this.handshakeCleanup();
            this.handshakeCleanup = null;
          }
          this.handshakeResolve = null;
          resolve();
        };

        this.handshakeResolve = finishHandshake;

        port1.onmessage = (event) => {
          this.handleIncomingPortMessage(event.data);
        };

        const onWindowMessage = (e: MessageEvent) => {
          if (e.data && e.data.type === 'HANDSHAKE_ACK' && e.data.instanceId === this.instanceId) {
            finishHandshake();
          }
        };

        window.addEventListener('message', onWindowMessage);

        const timeoutId = setTimeout(() => {
          finishHandshake();
        }, 3500);

        this.handshakeCleanup = () => {
          window.removeEventListener('message', onWindowMessage);
          clearTimeout(timeoutId);
        };

        // Handshake to iframe with port2
        if (this.iframe.contentWindow) {
          this.iframe.contentWindow.postMessage(
            { type: 'HANDSHAKE', instanceId: this.instanceId },
            '*',
            [this.channel.port2]
          );
        } else {
          if (this.handshakeCleanup) {
            this.handshakeCleanup();
            this.handshakeCleanup = null;
          }
          this.handshakeResolve = null;
          reject(new Error('Iframe contentWindow is not available'));
        }
      } catch (err) {
        reject(err instanceof Error ? err : new Error(String(err)));
      }
    });
  }

  private handleIncomingPortMessage(data: any) {
    if (!data) return;

    // Handle runtime logs
    if (data.type === 'LOG' && data.payload) {
      this.callbacks.onLog(data.payload as LogEntry);
      return;
    }

    // Handle scroll sync events
    if (data.type === 'SCROLL_EVENT' && data.payload) {
      this.callbacks.onScroll(data.payload);
      return;
    }

    // Handle Handshake ACK on port
    if (data.type === 'HANDSHAKE_ACK') {
      this.isConnected = true;
      if (this.handshakeResolve) {
        this.handshakeResolve();
      }
      return;
    }

    // Handle Request/Response
    if (data.requestId && this.pendingRequests.has(data.requestId)) {
      const pending = this.pendingRequests.get(data.requestId)!;
      clearTimeout(pending.timeoutId);
      this.pendingRequests.delete(data.requestId);

      if (data.success) {
        pending.resolve(data as IframeMessageResponse);
      } else {
        const errorMsg = data.error?.message || 'Operation failed in iframe runtime';
        const err = new Error(errorMsg);
        if (data.error?.stack) {
          err.stack = data.error.stack;
        }
        pending.reject(err);
      }
    }
  }

  public sendAction(
    action: IframeAction,
    payload: any,
    timeoutMs: number = 30000
  ): Promise<IframeMessageResponse> {
    return new Promise((resolve, reject) => {
      if (!this.channel) {
        return reject(new Error('MessageChannel not connected to iframe'));
      }

      const requestId = 'req_' + Date.now() + '_' + Math.random().toString(36).substr(2, 6);

      const timeoutId = setTimeout(() => {
        if (this.pendingRequests.has(requestId)) {
          this.pendingRequests.delete(requestId);
          reject(new Error(`Action [${action}] timed out after ${timeoutMs / 1000}s in runtime instance`));
        }
      }, timeoutMs);

      this.pendingRequests.set(requestId, {
        resolve,
        reject,
        timeoutId,
        action,
      });

      const message: IframeMessageRequest = {
        instanceId: this.instanceId,
        requestId,
        action,
        payload,
      };

      try {
        this.channel.port1.postMessage(message);
      } catch (err) {
        clearTimeout(timeoutId);
        this.pendingRequests.delete(requestId);
        reject(err instanceof Error ? err : new Error(String(err)));
      }
    });
  }

  public scrollTo(scrollX: number, scrollY: number) {
    if (!this.channel) return;
    try {
      this.channel.port1.postMessage({
        action: 'SCROLL_TO',
        payload: { scrollX, scrollY },
      });
    } catch {}
  }

  public destroy() {
    if (this.handshakeCleanup) {
      this.handshakeCleanup();
      this.handshakeCleanup = null;
    }
    this.handshakeResolve = null;

    if (this.channel) {
      try {
        this.channel.port1.postMessage({ action: 'DESTROY', payload: {} });
      } catch {}
    }

    for (const [, req] of this.pendingRequests) {
      clearTimeout(req.timeoutId);
      req.reject(new Error('Iframe runtime destroyed'));
    }
    this.pendingRequests.clear();

    if (this.channel) {
      try {
        this.channel.port1.close();
      } catch {}
      this.channel = null;
    }
    this.isConnected = false;
  }
}
