import { useCallback, useEffect, useRef, useState } from 'react';

export function read<T>(key: string, fallback: T): T {
  try {
    const v = JSON.parse(localStorage.getItem(key) ?? 'null');
    return v !== null && Array.isArray(v) === Array.isArray(fallback) ? v : fallback;
  } catch { return fallback; }
}
export const write = (key: string, value: unknown) => { try { localStorage.setItem(key, JSON.stringify(value)); } catch { /* storage blocked: keep working in memory */ } };

/** State persisted to localStorage and kept in step across tabs. */
export function useStored<T>(key: string, fallback: T) {
  const [value, setValue] = useState<T>(() => read(key, fallback));
  useEffect(() => {
    const sync = (e: StorageEvent) => { if (e.key === key) setValue(read(key, fallback)); };
    addEventListener('storage', sync);
    return () => removeEventListener('storage', sync);
  }, [key]); // eslint-disable-line react-hooks/exhaustive-deps
  const latest = useRef(value);
  latest.current = value;
  // Written immediately, not inside a state updater, so a change made while the component unmounts is kept.
  const set = useCallback((next: T | ((prev: T) => T)) => {
    const v = typeof next === 'function' ? (next as (p: T) => T)(latest.current) : next;
    latest.current = v;
    write(key, v);
    setValue(v);
  }, [key]);
  return [value, set] as const;
}
