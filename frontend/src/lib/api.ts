/**
 * One place for talking to the Express API.
 *
 *   const parts = await api.get<Part[]>('/parts', { params: { category: slug }, signal });
 *   await api.post<Part>('/parts', { name, price });
 */
const BASE_URL = import.meta.env.VITE_API_URL ?? '/api';

export function productImageUrl(imagePath: string) {
  const apiOrigin = new URL(BASE_URL, window.location.origin).origin;
  return new URL(imagePath, apiOrigin).href;
}

export class ApiError extends Error {
  constructor(
    message: string,
    readonly status: number,
    /** Validation messages by field name, ready to pass to an input's `error` prop */
    readonly fields: Record<string, string> = {},
    /** The server's error code, such as ACCOUNT_SUSPENDED, when it sends one */
    readonly code?: string,
    /** The server's details as sent, such as the line list of a checkout conflict */
    readonly details?: unknown,
  ) {
    super(message);
    this.name = 'ApiError';
  }
}

type Params = Record<string, string | number | boolean | undefined>;

interface RequestOptions {
  params?: Params;
  signal?: AbortSignal;
}

function buildUrl(path: string, params: Params = {}) {
  const query = new URLSearchParams();
  for (const [key, value] of Object.entries(params)) {
    if (value !== undefined) query.set(key, String(value));
  }
  const search = query.toString();
  return `${BASE_URL}${path}${search ? `?${search}` : ''}`;
}

type ErrorDetails = { field: string; message: string }[] | Record<string, unknown>;

function readFieldErrors(details: ErrorDetails): Record<string, string> {
  if (Array.isArray(details)) {
    return Object.fromEntries(details.map(({ field, message }) => [field, message]));
  }

  const entries = Object.entries(details).map(([field, value]) => {
    const message = Array.isArray(value) ? value[0] : value;
    return [field, String(message)];
  });
  return Object.fromEntries(entries);
}

async function request<T>(method: string, path: string, body?: unknown, options: RequestOptions = {}): Promise<T> {
  let response: Response;
  try {
    const headers = new Headers();
    if (method !== 'GET') {
      headers.set('X-CSRF-Protection', '1');
    }

    let requestBody: FormData | string | undefined;
    if (body instanceof FormData) {
      // The browser sets the multipart header, including the file boundary.
      requestBody = body;
    } else if (body !== undefined) {
      headers.set('Content-Type', 'application/json');
      requestBody = JSON.stringify(body);
    }

    response = await fetch(buildUrl(path, options.params), {
      method,
      signal: options.signal,
      credentials: 'include',
      headers,
      body: requestBody,
    });
  } catch (cause) {
    if (cause instanceof DOMException && cause.name === 'AbortError') throw cause;
    throw new ApiError('The server could not be reached. Check your connection and try again.', 0);
  }

  if (response.status === 204) return undefined as T;
  const payload = await response.json().catch(() => null);

  if (!response.ok) {
    const fallback = response.status >= 500
      ? 'The server had a problem. Try again in a moment.'
      : 'The request was not accepted.';
    const message = payload?.error?.message ?? payload?.message ?? fallback;
    const details = payload?.error?.details ?? payload?.errors ?? {};
    throw new ApiError(message, response.status, readFieldErrors(details), payload?.error?.code, details);
  }
  if (payload === null) throw new ApiError('The server sent an answer this page cannot read.', response.status);
  return payload as T;
}

export const api = {
  get: <T>(path: string, options?: RequestOptions) => request<T>('GET', path, undefined, options),
  post: <T>(path: string, body: unknown, options?: RequestOptions) => request<T>('POST', path, body, options),
  put: <T>(path: string, body: unknown, options?: RequestOptions) => request<T>('PUT', path, body, options),
  patch: <T>(path: string, body: unknown, options?: RequestOptions) => request<T>('PATCH', path, body, options),
  delete: <T = void>(path: string, options?: RequestOptions) => request<T>('DELETE', path, undefined, options),
};
