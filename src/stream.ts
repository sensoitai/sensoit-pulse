import EventSource from 'eventsource';
import { EventEmitter } from 'events';
import type { IoTClient } from './client';
import type { StreamOptions, StreamEvent, AnalyzeResult, Alert } from './types';
import { DEVICE_TYPES } from './types';
import { StreamError, DeviceTypeError } from './errors';

export class StreamClient {
  constructor(private readonly client: IoTClient) {}

  connect(
    deviceType: string,
    options: StreamOptions = {}
  ): StreamConnection {
    if (!DEVICE_TYPES.includes(deviceType as any)) {
      throw new DeviceTypeError(deviceType);
    }

    const params = new URLSearchParams();
    if (options.instanceId) params.set('instanceId', options.instanceId);
    if (options.windowSize) params.set('windowSize', String(options.windowSize));
    if (options.featureVersion) params.set('featureVersion', options.featureVersion);

    const queryString = params.toString();
    const path = `/stream/${deviceType}${queryString ? `?${queryString}` : ''}`;
    const url = this.client.getStreamUrl(path);

    return new StreamConnection(url, this.client.getApiKey());
  }
}

export class StreamConnection extends EventEmitter {
  private eventSource: EventSource | null = null;
  private reconnectAttempts = 0;
  private maxReconnectAttempts = 5;
  private reconnectDelay = 1000;

  constructor(
    private readonly url: string,
    private readonly apiKey: string
  ) {
    super();
    this.connect();
  }

  private connect(): void {
    this.eventSource = new EventSource(this.url, {
      headers: {
        Authorization: `Bearer ${this.apiKey}`,
      },
    });

    this.eventSource.onopen = () => {
      this.reconnectAttempts = 0;
      const event: StreamEvent = {
        type: 'connected',
        data: null,
        timestamp: Date.now(),
      };
      this.emit('connected', event);
    };

    this.eventSource.onmessage = (message) => {
      try {
        const data = JSON.parse(message.data);
        const event: StreamEvent = {
          type: 'analysis',
          data: data as AnalyzeResult,
          timestamp: Date.now(),
        };
        this.emit('data', event);
        this.emit('analysis', event.data);
      } catch (error) {
        this.emit('error', new StreamError('Failed to parse stream message'));
      }
    };

    this.eventSource.addEventListener('alert', (message) => {
      try {
        const data = JSON.parse((message as MessageEvent).data);
        const event: StreamEvent = {
          type: 'alert',
          data: data as Alert,
          timestamp: Date.now(),
        };
        this.emit('alert', event.data);
      } catch (error) {
        this.emit('error', new StreamError('Failed to parse alert message'));
      }
    });

    this.eventSource.onerror = () => {
      this.handleError();
    };
  }

  private handleError(): void {
    if (this.eventSource) {
      this.eventSource.close();
    }

    if (this.reconnectAttempts < this.maxReconnectAttempts) {
      this.reconnectAttempts++;
      const delay = this.reconnectDelay * Math.pow(2, this.reconnectAttempts - 1);

      setTimeout(() => {
        this.emit('reconnecting', { attempt: this.reconnectAttempts });
        this.connect();
      }, delay);
    } else {
      const event: StreamEvent = {
        type: 'disconnected',
        data: null,
        timestamp: Date.now(),
      };
      this.emit('disconnected', event);
      this.emit('error', new StreamError('Max reconnection attempts reached'));
    }
  }

  send(_readings: { timestamp: number; value: number }[]): void {
    // For SSE, we need to POST data to a separate endpoint
    // This is a no-op for pure SSE streams
    this.emit('warning', 'SSE streams are read-only. Use MQTT for bidirectional communication.');
  }

  close(): void {
    if (this.eventSource) {
      this.eventSource.close();
      this.eventSource = null;
    }
    const event: StreamEvent = {
      type: 'disconnected',
      data: null,
      timestamp: Date.now(),
    };
    this.emit('disconnected', event);
  }

  get connected(): boolean {
    return this.eventSource?.readyState === EventSource.OPEN;
  }
}
