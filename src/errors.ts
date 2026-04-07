export class SensoitPulseError extends Error {
  public readonly code: string;
  public readonly statusCode?: number;
  public readonly requestId?: string;
  public readonly details?: Record<string, unknown>;

  constructor(
    message: string,
    code: string,
    options?: {
      statusCode?: number;
      requestId?: string;
      details?: Record<string, unknown>;
    }
  ) {
    super(message);
    this.name = 'SensoitPulseError';
    this.code = code;
    this.statusCode = options?.statusCode;
    this.requestId = options?.requestId;
    this.details = options?.details;

    Object.setPrototypeOf(this, SensoitPulseError.prototype);
  }
}

export class ApiError extends SensoitPulseError {
  constructor(
    message: string,
    statusCode: number,
    options?: {
      code?: string;
      requestId?: string;
      details?: Record<string, unknown>;
    }
  ) {
    super(message, options?.code ?? 'API_ERROR', {
      statusCode,
      requestId: options?.requestId,
      details: options?.details,
    });
    this.name = 'ApiError';
    Object.setPrototypeOf(this, ApiError.prototype);
  }
}

export class ValidationError extends SensoitPulseError {
  public readonly field?: string;

  constructor(
    message: string,
    options?: {
      field?: string;
      details?: Record<string, unknown>;
    }
  ) {
    super(message, 'VALIDATION_ERROR', {
      details: options?.details,
    });
    this.name = 'ValidationError';
    this.field = options?.field;
    Object.setPrototypeOf(this, ValidationError.prototype);
  }
}

export class RateLimitError extends SensoitPulseError {
  public readonly retryAfter: number;
  public readonly limit: number;
  public readonly remaining: number;

  constructor(
    message: string,
    options: {
      retryAfter: number;
      limit: number;
      remaining: number;
      requestId?: string;
    }
  ) {
    super(message, 'RATE_LIMIT_EXCEEDED', {
      statusCode: 429,
      requestId: options.requestId,
      details: {
        retryAfter: options.retryAfter,
        limit: options.limit,
        remaining: options.remaining,
      },
    });
    this.name = 'RateLimitError';
    this.retryAfter = options.retryAfter;
    this.limit = options.limit;
    this.remaining = options.remaining;
    Object.setPrototypeOf(this, RateLimitError.prototype);
  }
}

export class AuthenticationError extends SensoitPulseError {
  constructor(message: string = 'Invalid or expired API key') {
    super(message, 'AUTHENTICATION_ERROR', { statusCode: 401 });
    this.name = 'AuthenticationError';
    Object.setPrototypeOf(this, AuthenticationError.prototype);
  }
}

export class DeviceTypeError extends SensoitPulseError {
  public readonly deviceType: string;

  constructor(deviceType: string) {
    super(
      `Unknown device type: ${deviceType}`,
      'INVALID_DEVICE_TYPE',
      { details: { deviceType } }
    );
    this.name = 'DeviceTypeError';
    this.deviceType = deviceType;
    Object.setPrototypeOf(this, DeviceTypeError.prototype);
  }
}

export class StreamError extends SensoitPulseError {
  constructor(message: string, details?: Record<string, unknown>) {
    super(message, 'STREAM_ERROR', { details });
    this.name = 'StreamError';
    Object.setPrototypeOf(this, StreamError.prototype);
  }
}

export class MqttError extends SensoitPulseError {
  constructor(message: string, details?: Record<string, unknown>) {
    super(message, 'MQTT_ERROR', { details });
    this.name = 'MqttError';
    Object.setPrototypeOf(this, MqttError.prototype);
  }
}
