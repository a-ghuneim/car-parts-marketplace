/**
 * One place for talking to the Express API.
 *
 *   const parts = await api.get<Part[]>('/parts', { params: { category: slug }, signal });
 *   await api.post<Part>('/parts', { name, price });
 */
export const tokenKey = 'partline.access-token';
const BASE_URL = import.meta.env.VITE_API_URL ?? '/api';

export class ApiError extends Error {
  constructor(
    message: string,
    readonly status: number,
    /** Validation messages by field name, ready to pass to an input's `error` prop */
    readonly fields: Record<string, string> = {},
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

async function request<T>(method: string, path: string, body?: unknown, options: RequestOptions = {}): Promise<T> {
  const token = sessionStorage.getItem(tokenKey);
  let response: Response;
  try {
    response = await fetch(buildUrl(path, options.params), {
      method,
      signal: options.signal,
      credentials: 'omit',
      headers: {
        ...(body === undefined || body instanceof FormData ? {} : { 'Content-Type': 'application/json' }),
        ...(token ? { Authorization: `Bearer ${token}` } : {}),
      },
      body: body instanceof FormData ? body : body === undefined ? undefined : JSON.stringify(body),
    });
  } catch (cause) {
    if (cause instanceof DOMException && cause.name === 'AbortError') throw cause;
    throw new ApiError('The server could not be reached. Check your connection and try again.', 0);
  }

  if (response.status === 204) return undefined as T;
  const payload = await response.json().catch(() => null);

  if (!response.ok) {
    const fallback = response.status >= 500 ? 'The server had a problem. Try again in a moment.' : 'The request was not accepted.';
    const details = payload?.error?.details ?? payload?.errors ?? {};
    const fields = Array.isArray(details)
      ? details.map(({ field, message }) => [field, message])
      : Object.entries(details).map(([key, value]) => [key, String(Array.isArray(value) ? value[0] : value)]);
    throw new ApiError(payload?.error?.message ?? payload?.message ?? fallback, response.status, Object.fromEntries(fields));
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
