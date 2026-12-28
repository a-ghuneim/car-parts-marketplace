import { useCallback, useEffect, useMemo, useState } from 'react';

export type AsyncState<T> =
  | { status: 'loading'; data?: undefined; error?: undefined }
  | { status: 'error'; data?: undefined; error: Error }
  | { status: 'success'; data: T; error?: undefined };

/**
 * Runs an async function and tracks loading, error and data.
 * Wrap `load` in useCallback: it runs again whenever that function changes.
 *
 *   const load = useCallback((signal: AbortSignal) => api.get<Part[]>('/parts', { signal }), []);
 *   const parts = useAsync(load);
 *   return <DataState state={parts} onRetry={parts.reload}>{(list) => ...}</DataState>;
 */
export function useAsync<T>(load: (signal: AbortSignal) => Promise<T>) {
  const [state, setState] = useState<AsyncState<T>>({ status: 'loading' });
  const [requestVersion, setRequestVersion] = useState(0);

  useEffect(() => {
    const controller = new AbortController();
    const { signal } = controller;
    setState({ status: 'loading' });

    async function runRequest() {
      try {
        const data = await load(signal);
        if (!signal.aborted) {
          setState({ status: 'success', data });
        }
      } catch (reason) {
        if (!signal.aborted) {
          const error = reason instanceof Error ? reason : new Error(String(reason));
          setState({ status: 'error', error });
        }
      }
    }

    void runRequest();
    // Cancel the old request when the inputs change or the component closes.
    return () => controller.abort();
  }, [load, requestVersion]);

  const reload = useCallback(() => setRequestVersion((version) => version + 1), []);
  return useMemo(() => ({ ...state, reload }), [state, reload]);
}
