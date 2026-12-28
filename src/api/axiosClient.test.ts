import { afterEach, describe, expect, it } from 'vitest';
import { AxiosError, AxiosHeaders } from 'axios';
import type { AxiosAdapter, AxiosResponse, InternalAxiosRequestConfig } from 'axios';
import { ApiError, axiosClient, errorMessage, unwrap } from './axiosClient';
import { useAuthStore } from '../store/useAuthStore';
import { guestLogin } from '../test/fixtures';

const originalAdapter = axiosClient.defaults.adapter;
afterEach(() => {
  axiosClient.defaults.adapter = originalAdapter;
});

function respond(status: number, data: unknown, seen?: (config: InternalAxiosRequestConfig) => void): AxiosAdapter {
  return (config) => {
    seen?.(config);
    const response: AxiosResponse = { data, status, statusText: '', headers: {}, config };
    if (status >= 400) {
      return Promise.reject(new AxiosError('Request failed', 'ERR_BAD_RESPONSE', config, null, response));
    }
    return Promise.resolve(response);
  };
}

describe('axiosClient', () => {
  it('menyisipkan Bearer token dari store', async () => {
    useAuthStore.getState().setGuest(guestLogin);
    let auth: string | undefined;
    axiosClient.defaults.adapter = respond(200, { success: true, message: 'ok', data: 1, errors: null }, (c) => {
      auth = AxiosHeaders.from(c.headers).get('Authorization')?.toString();
    });
    await unwrap(axiosClient.get('/x'));
    expect(auth).toBe('Bearer guest-token');
  });

  it('unwrap mengembalikan data dari envelope', async () => {
    axiosClient.defaults.adapter = respond(200, { success: true, message: 'ok', data: { a: 1 }, errors: null });
    await expect(unwrap<{ a: number }>(axiosClient.get('/x'))).resolves.toEqual({ a: 1 });
  });

  it('error envelope dinormalkan menjadi ApiError dengan fieldErrors', async () => {
    axiosClient.defaults.adapter = respond(400, {
      success: false,
      message: 'Validasi gagal',
      data: null,
      errors: [{ field: 'body.email', message: 'Email tidak valid' }],
    });
    const err = await unwrap(axiosClient.post('/auth/staff-login')).catch((e: unknown) => e);
    expect(err).toBeInstanceOf(ApiError);
    expect((err as ApiError).status).toBe(400);
    expect(errorMessage(err)).toBe('Validasi gagal: Email tidak valid');
  });

  it('401 pada endpoint terproteksi menghapus sesi', async () => {
    useAuthStore.getState().setGuest(guestLogin);
    axiosClient.defaults.adapter = respond(401, { success: false, message: 'Sesi berakhir', data: null, errors: null });
    await expect(unwrap(axiosClient.get('/requests'))).rejects.toThrow('Sesi berakhir');
    expect(useAuthStore.getState().token).toBeNull();
  });

  it('401 pada login tidak menghapus sesi lain', async () => {
    useAuthStore.getState().setGuest(guestLogin);
    axiosClient.defaults.adapter = respond(401, { success: false, message: 'Email atau password salah', data: null, errors: null });
    await expect(unwrap(axiosClient.post('/auth/staff-login'))).rejects.toThrow();
    expect(useAuthStore.getState().token).toBe('guest-token');
  });

  it('network error memberi pesan yang jelas', async () => {
    axiosClient.defaults.adapter = (config) => Promise.reject(new AxiosError('Network Error', 'ERR_NETWORK', config));
    await expect(unwrap(axiosClient.get('/x'))).rejects.toThrow('Tidak dapat terhubung ke server');
  });
});
