import axios, { type AxiosError, type InternalAxiosRequestConfig } from "axios";
import { useAuthStore } from "@/store/authStore";
import type { UserProfile } from "@/types";

const baseURL =
  import.meta.env.VITE_API_BASE_URL || "http://localhost:8000/api/v1";

export const api = axios.create({
  baseURL,
  withCredentials: true,
  headers: {
    "Content-Type": "application/json",
  },
});

interface RetryableRequestConfig extends InternalAxiosRequestConfig {
  _retry?: boolean;
}

interface RefreshResponse {
  access: string;
  user: UserProfile;
}

let refreshPromise: Promise<RefreshResponse> | null = null;

export async function refreshSessionCookie(): Promise<RefreshResponse> {
  if (!refreshPromise) {
    refreshPromise = axios
      .post<RefreshResponse>(
        `${baseURL}/auth/refresh/`,
        {},
        { withCredentials: true }
      )
      .then((res) => {
        useAuthStore.getState().setAuth(res.data.access, res.data.user);
        return res.data;
      })
      .finally(() => {
        refreshPromise = null;
      });
  }
  return refreshPromise;
}

api.interceptors.request.use((config) => {
  const token = useAuthStore.getState().accessToken;
  if (token && config.headers) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

api.interceptors.response.use(
  (response) => response,
  async (error: AxiosError) => {
    const originalRequest = error.config as RetryableRequestConfig | undefined;
    const url = originalRequest?.url || "";
    const isAuthEndpoint =
      url.includes("/auth/login/") ||
      url.includes("/auth/register/") ||
      url.includes("/auth/verify-otp/") ||
      url.includes("/auth/refresh/");

    if (
      error.response?.status === 401 &&
      originalRequest &&
      !originalRequest._retry &&
      !isAuthEndpoint
    ) {
      originalRequest._retry = true;
      try {
        const refreshed = await refreshSessionCookie();
        if (originalRequest.headers) {
          originalRequest.headers.Authorization = `Bearer ${refreshed.access}`;
        }
        return api(originalRequest);
      } catch {
        useAuthStore.getState().clearAuth();
        return Promise.reject(error);
      }
    }

    return Promise.reject(error);
  }
);

export function extractApiError(
  error: unknown,
  fallback = "Something went wrong. Please try again."
): { detail: string; code: string } {
  if (axios.isAxiosError(error) && error.response?.data) {
    const data = error.response.data as { detail?: string; code?: string };
    return {
      detail: data.detail || fallback,
      code: data.code || "error",
    };
  }
  return { detail: fallback, code: "error" };
}
