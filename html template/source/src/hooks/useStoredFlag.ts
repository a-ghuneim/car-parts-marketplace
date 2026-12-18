import { useCallback, useState } from 'react';

/** A boolean that survives a page reload. Falls back to memory if storage is blocked. */
export function useStoredFlag(key: string, initial = false) {
  const [value, setValue] = useState(() => {
    try {
      const saved = localStorage.getItem(key);
      return saved === null ? initial : saved === 'true';
    } catch {
      return initial;
    }
  });

  const update = useCallback(
    (next: boolean) => {
      setValue(next);
      try {
        localStorage.setItem(key, String(next));
      } catch {
        // Private mode: keep the in-memory value
      }
    },
    [key],
  );

  return [value, update] as const;
}
