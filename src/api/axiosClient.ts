import axios, { AxiosError } from 'axios';
import type { AxiosResponse } from 'axios';
import type { ApiResponse, FieldError } from '../types/api.types';
import { useAuthStore } from '../store/useAuthStore';

export const API_BASE_URL = (import.meta.env.VITE_API_URL ?? '').replace(/\/+$/, '');

export const axiosClient = axios.create({
  baseURL: `${API_BASE_URL}/api/v1`,
  timeout: 15000,
  headers: { 'Content-Type': 'application/json' },
});

axiosClient.interceptors.request.use((config) => {
  const token = useAuthStore.getState().token;
  if (token) config.headers.set('Authorization', `Bearer ${token}`);
  return config;
});

const PUBLIC_AUTH_PATHS = ['/auth/guest-qr', '/auth/staff-login'];

axiosClient.interceptors.response.use(
  (res) => res,
  (error: unknown) => {
    if (error instanceof AxiosError && error.response?.status === 401) {
      const url = error.config?.url ?? '';
      if (!PUBLIC_AUTH_PATHS.some((p) => url.endsWith(p))) {
        // Token kedaluwarsa / sesi tamu berakhir: ProtectedRoute akan mengarahkan ulang.
        useAuthStore.getState().logout();
      }
    }
    return Promise.reject(error);
  },
);

export class ApiError extends Error {
  readonly status: number;
  readonly fieldErrors: FieldError[];

  constructor(message: string, status: number, fieldErrors: FieldError[] = []) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
    this.fieldErrors = fieldErrors;
  }
}

function isApiResponse(value: unknown): value is ApiResponse<unknown> {
  return typeof value === 'object' && value !== null && 'success' in value && 'message' in value;
}

export function toApiError(error: unknown): ApiError {
  if (error instanceof ApiError) return error;
  if (error instanceof AxiosError) {
    const body: unknown = error.response?.data;
    if (isApiResponse(body)) {
      return new ApiError(body.message, error.response?.status ?? 0, body.errors ?? []);
    }
    if (!error.response) return new ApiError('Tidak dapat terhubung ke server', 0);
    return new ApiError(error.message, error.response.status);
  }
  return new ApiError(error instanceof Error ? error.message : 'Terjadi kesalahan', 0);
}

/** Mengambil `data` dari envelope ApiResponse dan menormalkan error menjadi ApiError. */
export async function unwrap<T>(request: Promise<AxiosResponse<ApiResponse<T>>>): Promise<T> {
  try {
    const res = await request;
    if (!res.data.success) throw new ApiError(res.data.message, res.status, res.data.errors ?? []);
    return res.data.data as T;
  } catch (error) {
    throw toApiError(error);
  }
}

export function errorMessage(error: unknown): string {
  const err = toApiError(error);
  if (err.fieldErrors.length > 0) {
    return `${err.message}: ${err.fieldErrors.map((f) => f.message).join(', ')}`;
  }
  return err.message;
}
