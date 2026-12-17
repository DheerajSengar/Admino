/**
 * Generic HTTP/data client contract for repositories.
 * Concrete backend adapters will be wired once backend API specifications are provided.
 */
export interface HttpClient {
  get<TResponse>(path: string, signal?: AbortSignal): Promise<TResponse>;
  post<TResponse, TBody = unknown>(
    path: string,
    body?: TBody,
    signal?: AbortSignal,
  ): Promise<TResponse>;
  put<TResponse, TBody = unknown>(
    path: string,
    body?: TBody,
    signal?: AbortSignal,
  ): Promise<TResponse>;
  patch<TResponse, TBody = unknown>(
    path: string,
    body?: TBody,
    signal?: AbortSignal,
  ): Promise<TResponse>;
  delete<TResponse = void>(path: string, signal?: AbortSignal): Promise<TResponse>;
}
