import { env } from '@/config/env';
import type { HttpClient } from '@/repositories/types';
import type { ApiErrorEnvelope } from '@/types/api';

export class ApiClientError extends Error {
  public readonly status: number;
  public readonly code: string;
  public readonly details?: Record<string, string[]>;
  public readonly requestId?: string;

  constructor(
    status: number,
    code: string,
    message: string,
    details?: Record<string, string[]>,
    requestId?: string,
  ) {
    super(message);
    this.name = 'ApiClientError';
    this.status = status;
    this.code = code;
    this.details = details;
    this.requestId = requestId;
  }
}

let accessTokenGetter: () => string | null = () => null;
let unauthorizedHandler: (() => Promise<string | null>) | null = null;

export function configureHttpClientAuth(
  getAccessToken: () => string | null,
  onUnauthorized?: () => Promise<string | null>,
): void {
  accessTokenGetter = getAccessToken;
  unauthorizedHandler = onUnauthorized ?? null;
}

async function requestJson<TResponse>(
  method: 'GET' | 'POST' | 'PUT' | 'PATCH' | 'DELETE',
  path: string,
  body?: unknown,
  signal?: AbortSignal,
  retried = false,
): Promise<TResponse> {
  const token = accessTokenGetter();
  const headers: Record<string, string> = {
    Accept: 'application/json',
  };

  if (body !== undefined) {
    headers['Content-Type'] = 'application/json';
  }
  if (token) {
    headers.Authorization = `Bearer ${token}`;
  }

  const response = await fetch(`${env.apiBaseUrl}${path}`, {
    method,
    headers,
    body: body !== undefined ? JSON.stringify(body) : undefined,
    signal,
  });

  if (response.status === 401 && !retried && unauthorizedHandler && !path.startsWith('/auth/')) {
    const refreshedToken = await unauthorizedHandler();
    if (refreshedToken) {
      return requestJson<TResponse>(method, path, body, signal, true);
    }
  }

  const payload = (await response.json().catch(() => null)) as ApiErrorEnvelope | TResponse | null;

  if (!response.ok) {
    const errBody = payload as ApiErrorEnvelope | null;
    throw new ApiClientError(
      response.status,
      errBody?.error?.code ?? 'HTTP_ERROR',
      errBody?.error?.message ?? `Request failed with status ${response.status}`,
      errBody?.error?.details,
      errBody?.requestId,
    );
  }

  return payload as TResponse;
}

export const httpClient: HttpClient = {
  get: (path, signal) => requestJson('GET', path, undefined, signal),
  post: (path, body, signal) => requestJson('POST', path, body, signal),
  put: (path, body, signal) => requestJson('PUT', path, body, signal),
  patch: (path, body, signal) => requestJson('PATCH', path, body, signal),
  delete: (path, signal) => requestJson('DELETE', path, undefined, signal),
};
