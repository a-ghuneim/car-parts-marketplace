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
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    const controller = new AbortController();
    setState({ status: 'loading' });

    load(controller.signal).then(
      (data) => {
        if (!controller.signal.aborted) setState({ status: 'success', data });
      },
      (reason: unknown) => {
        if (controller.signal.aborted) return;
        setState({ status: 'error', error: reason instanceof Error ? reason : new Error(String(reason)) });
      },
    );

    return () => controller.abort();
  }, [load, attempt]);

  const reload = useCallback(() => setAttempt((n) => n + 1), []);
  return useMemo(() => ({ ...state, reload }), [state, reload]);
}
