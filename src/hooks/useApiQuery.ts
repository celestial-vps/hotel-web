import { useCallback, useEffect, useRef, useState } from 'react';
import type { DependencyList, Dispatch, SetStateAction } from 'react';
import { errorMessage } from '../api/axiosClient';

export interface ApiQuery<T> {
  data: T | null;
  setData: Dispatch<SetStateAction<T | null>>;
  /** true sampai fetch pertama untuk deps saat ini selesai. */
  loading: boolean;
  error: string | null;
  /** Fetch ulang tanpa mengosongkan data yang sedang tampil. */
  reload: () => Promise<void>;
}

/**
 * Fetch data dengan state loading/error standar.
 * Saat deps berubah, data & error lama dibuang (mencegah data kategori lama tampil),
 * dan respons yang datang terlambat dari deps sebelumnya diabaikan.
 */
export function useApiQuery<T>(fetcher: () => Promise<T>, deps: DependencyList): ApiQuery<T> {
  const [data, setData] = useState<T | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const requestId = useRef(0);
  const fetcherRef = useRef(fetcher);
  fetcherRef.current = fetcher;

  const run = useCallback(async () => {
    const id = ++requestId.current;
    try {
      const result = await fetcherRef.current();
      if (id !== requestId.current) return;
      setData(result);
      setError(null);
    } catch (err) {
      if (id !== requestId.current) return;
      setError(errorMessage(err));
    } finally {
      if (id === requestId.current) setLoading(false);
    }
  }, []);

  useEffect(() => {
    setData(null);
    setError(null);
    setLoading(true);
    void run();
    return () => {
      requestId.current += 1;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, deps);

  return { data, setData, loading, error, reload: run };
}
