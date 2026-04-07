import type { IoTClient } from './client';
import type {
  AnalyzeRequest,
  AnalyzeResult,
  PredictRequest,
  PredictResult,
  AnomalyRequest,
  AnomalyResult,
  HealthScoreRequest,
  HealthScoreResult,
} from './types';
import { DEVICE_TYPES } from './types';
import { ValidationError, DeviceTypeError } from './errors';

export class AnalyzeClient {
  constructor(private readonly client: IoTClient) {}

  async analyze(request: AnalyzeRequest): Promise<AnalyzeResult> {
    this.validateAnalyze(request);

    const response = await this.client.post<AnalyzeResult>('/analyze', request);

    if (!response.success || !response.data) {
      throw new Error(response.error?.message ?? 'Analysis failed');
    }

    return response.data;
  }

  async predict(request: PredictRequest): Promise<PredictResult> {
    this.validatePredict(request);

    const response = await this.client.post<PredictResult>('/predict', request);

    if (!response.success || !response.data) {
      throw new Error(response.error?.message ?? 'Prediction failed');
    }

    return response.data;
  }

  async detectAnomaly(request: AnomalyRequest): Promise<AnomalyResult> {
    this.validateAnomaly(request);

    const response = await this.client.post<AnomalyResult>('/anomaly', request);

    if (!response.success || !response.data) {
      throw new Error(response.error?.message ?? 'Anomaly detection failed');
    }

    return response.data;
  }

  async getHealthScore(request: HealthScoreRequest): Promise<HealthScoreResult> {
    this.validateHealthScore(request);

    const response = await this.client.post<HealthScoreResult>('/health-score', request);

    if (!response.success || !response.data) {
      throw new Error(response.error?.message ?? 'Health score calculation failed');
    }

    return response.data;
  }

  private validateAnalyze(request: AnalyzeRequest): void {
    this.validateDeviceType(request.deviceType);
    this.validateReadings(request.readings);

    if (request.options?.windowSize !== undefined) {
      if (request.options.windowSize < 10 || request.options.windowSize > 1000) {
        throw new ValidationError('Window size must be between 10 and 1000', {
          field: 'options.windowSize',
        });
      }
    }
  }

  private validatePredict(request: PredictRequest): void {
    this.validateDeviceType(request.deviceType);
    this.validateReadings(request.readings);

    if (request.horizon < 1 || request.horizon > 100) {
      throw new ValidationError('Horizon must be between 1 and 100', {
        field: 'horizon',
      });
    }

    if (request.confidence !== undefined) {
      if (request.confidence < 0.5 || request.confidence > 0.99) {
        throw new ValidationError('Confidence must be between 0.5 and 0.99', {
          field: 'confidence',
        });
      }
    }
  }

  private validateAnomaly(request: AnomalyRequest): void {
    this.validateDeviceType(request.deviceType);
    this.validateReadings(request.readings);

    if (request.sensitivity && !['low', 'medium', 'high'].includes(request.sensitivity)) {
      throw new ValidationError('Sensitivity must be low, medium, or high', {
        field: 'sensitivity',
      });
    }

    if (
      request.method &&
      !['isolation_forest', 'autoencoder', 'statistical'].includes(request.method)
    ) {
      throw new ValidationError(
        'Method must be isolation_forest, autoencoder, or statistical',
        { field: 'method' }
      );
    }
  }

  private validateHealthScore(request: HealthScoreRequest): void {
    this.validateDeviceType(request.deviceType);
    this.validateReadings(request.readings);

    if (request.baselineReadings) {
      this.validateReadings(request.baselineReadings, 'baselineReadings');
    }
  }

  private validateDeviceType(deviceType: string): void {
    if (!DEVICE_TYPES.includes(deviceType as any)) {
      throw new DeviceTypeError(deviceType);
    }
  }

  private validateReadings(
    readings: { timestamp: number; value: number }[],
    fieldName = 'readings'
  ): void {
    if (!readings || !Array.isArray(readings)) {
      throw new ValidationError(`${fieldName} must be an array`, { field: fieldName });
    }

    if (readings.length === 0) {
      throw new ValidationError(`At least one reading is required`, { field: fieldName });
    }

    if (readings.length > 10000) {
      throw new ValidationError(`Maximum 10000 readings per request`, { field: fieldName });
    }

    for (let i = 0; i < readings.length; i++) {
      const reading = readings[i];
      if (!reading || typeof reading !== 'object') {
        throw new ValidationError(`Invalid reading at index ${i}`, {
          field: `${fieldName}[${i}]`,
        });
      }
      if (typeof reading.timestamp !== 'number') {
        throw new ValidationError(`Invalid timestamp at index ${i}`, {
          field: `${fieldName}[${i}].timestamp`,
        });
      }
      if (typeof reading.value !== 'number' || isNaN(reading.value)) {
        throw new ValidationError(`Invalid value at index ${i}`, {
          field: `${fieldName}[${i}].value`,
        });
      }
    }
  }
}
