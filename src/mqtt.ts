import mqtt, { MqttClient as MqttClientBase, IClientOptions } from 'mqtt';
import { EventEmitter } from 'events';
import type { Reading, AnalyzeResult, Alert, DeviceType } from './types';
import { DEVICE_TYPES } from './types';
import { MqttError, DeviceTypeError } from './errors';

export interface MqttClientOptions {
  keepalive?: number;
  reconnectPeriod?: number;
  connectTimeout?: number;
}

export class MqttClient extends EventEmitter {
  private client: MqttClientBase | null = null;
  private readonly apiKey: string;
  private readonly brokerUrl: string;
  private readonly options: MqttClientOptions;
  private subscriptions: Set<string> = new Set();

  constructor(apiKey: string, brokerUrl: string, options: MqttClientOptions = {}) {
    super();
    this.apiKey = apiKey;
    this.brokerUrl = brokerUrl;
    this.options = options;
  }

  async connect(): Promise<void> {
    return new Promise((resolve, reject) => {
      const clientOptions: IClientOptions = {
        username: 'api',
        password: this.apiKey,
        keepalive: this.options.keepalive ?? 60,
        reconnectPeriod: this.options.reconnectPeriod ?? 5000,
        connectTimeout: this.options.connectTimeout ?? 30000,
        clean: true,
      };

      this.client = mqtt.connect(this.brokerUrl, clientOptions);

      this.client.on('connect', () => {
        this.emit('connected');
        resolve();
      });

      this.client.on('error', (error) => {
        const mqttError = new MqttError(error.message);
        this.emit('error', mqttError);
        if (!this.client?.connected) {
          reject(mqttError);
        }
      });

      this.client.on('close', () => {
        this.emit('disconnected');
      });

      this.client.on('reconnect', () => {
        this.emit('reconnecting');
      });

      this.client.on('message', (topic, payload) => {
        this.handleMessage(topic, payload);
      });
    });
  }

  private handleMessage(topic: string, payload: Buffer): void {
    try {
      const data = JSON.parse(payload.toString());
      const parts = topic.split('/');

      if (parts[0] === 'sensoit') {
        const messageType = parts[1];
        const deviceType = parts[2];
        const instanceId = parts[3];

        switch (messageType) {
          case 'analysis':
            this.emit('analysis', {
              deviceType,
              instanceId,
              data: data as AnalyzeResult,
            });
            break;
          case 'alert':
            this.emit('alert', {
              deviceType,
              instanceId,
              data: data as Alert,
            });
            break;
          default:
            this.emit('message', { topic, data });
        }
      } else {
        this.emit('message', { topic, data });
      }
    } catch (error) {
      this.emit('error', new MqttError('Failed to parse MQTT message'));
    }
  }

  subscribe(deviceType: DeviceType, instanceId?: string): void {
    if (!this.client?.connected) {
      throw new MqttError('MQTT client not connected');
    }

    if (!DEVICE_TYPES.includes(deviceType)) {
      throw new DeviceTypeError(deviceType);
    }

    const topic = instanceId
      ? `sensoit/+/${deviceType}/${instanceId}`
      : `sensoit/+/${deviceType}/#`;

    this.client.subscribe(topic, (error) => {
      if (error) {
        this.emit('error', new MqttError(`Failed to subscribe: ${error.message}`));
      } else {
        this.subscriptions.add(topic);
        this.emit('subscribed', { topic, deviceType, instanceId });
      }
    });
  }

  unsubscribe(deviceType: DeviceType, instanceId?: string): void {
    if (!this.client?.connected) {
      throw new MqttError('MQTT client not connected');
    }

    const topic = instanceId
      ? `sensoit/+/${deviceType}/${instanceId}`
      : `sensoit/+/${deviceType}/#`;

    this.client.unsubscribe(topic, (error) => {
      if (error) {
        this.emit('error', new MqttError(`Failed to unsubscribe: ${error.message}`));
      } else {
        this.subscriptions.delete(topic);
        this.emit('unsubscribed', { topic, deviceType, instanceId });
      }
    });
  }

  publish(
    deviceType: DeviceType,
    instanceId: string,
    readings: Reading[]
  ): void {
    if (!this.client?.connected) {
      throw new MqttError('MQTT client not connected');
    }

    if (!DEVICE_TYPES.includes(deviceType)) {
      throw new DeviceTypeError(deviceType);
    }

    const topic = `sensoit/data/${deviceType}/${instanceId}`;
    const payload = JSON.stringify({ readings, timestamp: Date.now() });

    this.client.publish(topic, payload, { qos: 1 }, (error) => {
      if (error) {
        this.emit('error', new MqttError(`Failed to publish: ${error.message}`));
      } else {
        this.emit('published', { topic, readingCount: readings.length });
      }
    });
  }

  disconnect(): void {
    if (this.client) {
      this.client.end(true);
      this.client = null;
      this.subscriptions.clear();
    }
  }

  get connected(): boolean {
    return this.client?.connected ?? false;
  }

  get activeSubscriptions(): string[] {
    return Array.from(this.subscriptions);
  }
}
