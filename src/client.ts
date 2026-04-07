import axios, { AxiosInstance, AxiosError } from 'axios';
import { ApiError, RateLimitError, AuthenticationError } from './errors';
import type { ApiResponse } from './types';

const DEFAULT_BASE_URL = 'https://api.sensoit.com/v1';

export interface ClientOptions {
  baseUrl?: string;
  timeout?: number;
  retries?: number;
}

export class IoTClient {
  private readonly apiKey: string;
  private readonly http: AxiosInstance;
  private readonly retries: number;
  public readonly isTestMode: boolean;

  constructor(apiKey: string, options: ClientOptions = {}) {
    this.apiKey = apiKey;
    this.isTestMode = apiKey.startsWith('si_test_');
    this.retries = options.retries ?? 3;

    this.http = axios.create({
      baseURL: options.baseUrl ?? DEFAULT_BASE_URL,
      timeout: options.timeout ?? 30000,
      headers: {
        'Authorization': `Bearer ${apiKey}`,
        'Content-Type': 'application/json',
        'X-SDK-Version': '1.0.0',
        'X-SDK-Language': 'node',
      },
    });

    this.setupInterceptors();
  }

  private setupInterceptors(): void {
    this.http.interceptors.response.use(
      response => response,
      (error: AxiosError<{ error?: { code: string; message: string } }>) => {
        if (!error.response) {
          throw new ApiError(
            'Network error: Unable to reach the API',
            0,
            { code: 'NETWORK_ERROR' }
          );
        }

        const { status, data, headers } = error.response;
        const requestId = headers['x-request-id'] as string | undefined;
        const errorData = data?.error;

        switch (status) {
          case 401:
            throw new AuthenticationError(errorData?.message);
          case 429:
            throw new RateLimitError(errorData?.message ?? 'Rate limit exceeded', {
              retryAfter: parseInt(headers['retry-after'] as string, 10) || 60,
              limit: parseInt(headers['x-ratelimit-limit'] as string, 10) || 0,
              remaining: parseInt(headers['x-ratelimit-remaining'] as string, 10) || 0,
              ...(requestId && { requestId }),
            });
          default:
            throw new ApiError(
              errorData?.message ?? 'An unexpected error occurred',
              status,
              {
                ...(errorData?.code && { code: errorData.code }),
                ...(requestId && { requestId }),
              }
            );
        }
      }
    );
  }

  async request<T>(
    method: 'GET' | 'POST' | 'PUT' | 'DELETE',
    path: string,
    data?: unknown,
    attempt = 1
  ): Promise<ApiResponse<T>> {
    try {
      const response = await this.http.request<ApiResponse<T>>({
        method,
        url: path,
        data,
      });
      return response.data;
    } catch (error) {
      if (error instanceof RateLimitError && attempt < this.retries) {
        await this.sleep(error.retryAfter * 1000);
        return this.request<T>(method, path, data, attempt + 1);
      }
      throw error;
    }
  }

  async get<T>(path: string): Promise<ApiResponse<T>> {
    return this.request<T>('GET', path);
  }

  async post<T>(path: string, data: unknown): Promise<ApiResponse<T>> {
    return this.request<T>('POST', path, data);
  }

  getStreamUrl(path: string): string {
    const baseUrl = this.http.defaults.baseURL ?? DEFAULT_BASE_URL;
    return `${baseUrl}${path}`;
  }

  getApiKey(): string {
    return this.apiKey;
  }

  private sleep(ms: number): Promise<void> {
    return new Promise(resolve => setTimeout(resolve, ms));
  }
}
