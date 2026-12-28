import { describe, expect, it } from 'vitest';
import { act, renderHook, waitFor } from '@testing-library/react';
import { useApiQuery } from './useApiQuery';

function deferred<T>() {
  let resolve: (v: T) => void = () => undefined;
  const promise = new Promise<T>((r) => {
    resolve = r;
  });
  return { promise, resolve };
}

describe('useApiQuery', () => {
  it('loading -> data', async () => {
    const { result } = renderHook(() => useApiQuery(() => Promise.resolve([1, 2]), []));
    expect(result.current.loading).toBe(true);
    await waitFor(() => expect(result.current.data).toEqual([1, 2]));
    expect(result.current.loading).toBe(false);
  });

  it('error dinormalkan menjadi pesan', async () => {
    const { result } = renderHook(() => useApiQuery<number>(() => Promise.reject(new Error('Gagal')), []));
    await waitFor(() => expect(result.current.error).toBe('Gagal'));
  });

  it('deps berubah: data lama dibuang & respons lama yang terlambat diabaikan', async () => {
    const slow = deferred<string>();
    const fast = deferred<string>();
    const { result, rerender } = renderHook(({ key }) => useApiQuery(() => (key === 'a' ? slow.promise : fast.promise), [key]), {
      initialProps: { key: 'a' },
    });

    rerender({ key: 'b' });
    expect(result.current.data).toBeNull();
    expect(result.current.loading).toBe(true);

    await act(async () => {
      fast.resolve('B');
      await fast.promise;
    });
    await act(async () => {
      slow.resolve('A');
      await slow.promise;
    });
    expect(result.current.data).toBe('B');
  });
});
