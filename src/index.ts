import { IoTClient } from './client';
import { AnalyzeClient } from './analyze';
import { StreamClient } from './stream';
import { MqttClient } from './mqtt';

export class SensoitPulse {
  private client: IoTClient;
  private analyzeClient: AnalyzeClient;
  private streamClient: StreamClient;
  private mqttClient: MqttClient | null = null;

  constructor(
    apiKey: string,
    options: {
      baseUrl?: string;
      mqttUrl?: string;
    } = {}
  ) {
    if (!apiKey) {
      throw new Error('API key is required');
    }

    if (!apiKey.startsWith('si_live_') && !apiKey.startsWith('si_test_')) {
      throw new Error('Invalid API key format. Expected si_live_* or si_test_*');
    }

    this.client = new IoTClient(apiKey, options);
    this.analyzeClient = new AnalyzeClient(this.client);
    this.streamClient = new StreamClient(this.client);
    if (options.mqttUrl) {
      this.mqttClient = new MqttClient(apiKey, options.mqttUrl);
    }
  }

  get isTestMode(): boolean {
    return this.client.isTestMode;
  }

  async analyze(request: import('./types').AnalyzeRequest) {
    return this.analyzeClient.analyze(request);
  }

  async predict(request: import('./types').PredictRequest) {
    return this.analyzeClient.predict(request);
  }

  async detectAnomaly(request: import('./types').AnomalyRequest) {
    return this.analyzeClient.detectAnomaly(request);
  }

  async getHealthScore(request: import('./types').HealthScoreRequest) {
    return this.analyzeClient.getHealthScore(request);
  }

  stream(deviceType: string, options?: import('./types').StreamOptions) {
    return this.streamClient.connect(deviceType, options);
  }

  mqtt() {
    if (!this.mqttClient) {
      throw new Error('MQTT not configured. Provide mqttUrl in constructor options.');
    }
    return this.mqttClient;
  }
}

export default SensoitPulse;

export { IoTClient } from './client';
export { AnalyzeClient } from './analyze';
export { StreamClient } from './stream';
export { MqttClient } from './mqtt';
export { SensoitPulseError, ApiError, ValidationError, RateLimitError } from './errors';
export type {
  DeviceType,
  DeviceCategory,
  Reading,
  AnalyzeRequest,
  AnalyzeResult,
  PredictRequest,
  PredictResult,
  AnomalyRequest,
  AnomalyResult,
  HealthScoreRequest,
  HealthScoreResult,
  StreamOptions,
  StreamEvent,
  FeatureVersion,
} from './types';
export { DEVICE_TYPES, DEVICE_CATEGORIES } from './types';
