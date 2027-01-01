import { useEffect } from "react";
import { useQuery } from "@tanstack/react-query";
import { api, refreshSessionCookie } from "@/lib/api";
import { useAuthStore } from "@/store/authStore";
import type { College } from "@/types";

export function useAuth() {
  return useAuthStore();
}

export function useCollegesQuery() {
  return useQuery<College[]>({
    queryKey: ["colleges"],
    queryFn: async () => {
      const response = await api.get<College[]>("/colleges/");
      return response.data;
    },
  });
}

export function useAuthBootstrap() {
  const { isInitialized, setInitialized, clearAuth } = useAuthStore();

  useEffect(() => {
    if (isInitialized) {
      return;
    }
    let mounted = true;
    refreshSessionCookie()
      .catch(() => {
        if (mounted) {
          clearAuth();
        }
      })
      .finally(() => {
        if (mounted) {
          setInitialized(true);
        }
      });

    return () => {
      mounted = false;
    };
  }, [isInitialized, setInitialized, clearAuth]);
}
