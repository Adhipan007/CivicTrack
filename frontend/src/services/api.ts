import axios, { AxiosError } from 'axios';

let memoryToken: string | null = null;
let onUnauthorizedCallback: (() => void) | null = null;

export function setAuthToken(token: string | null): void {
  memoryToken = token;
}

export function getAuthToken(): string | null {
  return memoryToken;
}

export function registerUnauthorizedHandler(cb: () => void): void {
  onUnauthorizedCallback = cb;
}

export function resolveAssetUrl(url: string): string {
  if (!url) return url;
  if (url.startsWith('/uploads/')) {
    const apiBase = import.meta.env.VITE_API_BASE_URL;
    if (apiBase && /^https?:\/\//i.test(apiBase)) {
      try {
        return `${new URL(apiBase).origin}${url}`;
      } catch {
        return url;
      }
    }
  }
  return url;
}

export const api = axios.create({
  baseURL: import.meta.env.VITE_API_BASE_URL || '/api',
  withCredentials: true,
  headers: {
    'X-Requested-With': 'XMLHttpRequest',
  },
});

api.interceptors.request.use((config) => {
  if (memoryToken) {
    config.headers = config.headers ?? {};
    config.headers.Authorization = `Bearer ${memoryToken}`;
  }
  return config;
});

api.interceptors.response.use(
  (response) => response,
  (error: AxiosError<{ message?: string; errors?: Record<string, string> }>) => {
    const status = error.response?.status;
    const reqUrl = error.config?.url ?? '';
    const isAuthProbe = reqUrl.includes('/auth/me') || reqUrl.includes('/auth/login');
    if (status === 401 && !isAuthProbe && memoryToken) {
      memoryToken = null;
      if (onUnauthorizedCallback) {
        onUnauthorizedCallback();
      }
    }
    return Promise.reject(error);
  }
);

export interface ApiErrorInfo {
  message: string;
  fieldErrors: Record<string, string>;
  status?: number;
}

export function extractApiError(err: unknown, fallback = 'Something went wrong. Please try again.'): ApiErrorInfo {
  if (axios.isAxiosError(err)) {
    const data = err.response?.data as { message?: string; errors?: Record<string, string> } | undefined;
    return {
      message: data?.message || err.message || fallback,
      fieldErrors: data?.errors || {},
      status: err.response?.status,
    };
  }
  if (err instanceof Error) {
    return { message: err.message, fieldErrors: {} };
  }
  return { message: fallback, fieldErrors: {} };
}
