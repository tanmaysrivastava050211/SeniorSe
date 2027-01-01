import { create } from "zustand";
import type { UserProfile } from "@/types";

interface AuthState {
  accessToken: string | null;
  user: UserProfile | null;
  pendingVerificationEmail: string | null;
  isInitialized: boolean;
  setAuth: (accessToken: string, user: UserProfile) => void;
  setPendingVerificationEmail: (email: string | null) => void;
  setInitialized: (initialized: boolean) => void;
  clearAuth: () => void;
}

/**
 * Access token is kept strictly in memory (never localStorage).
 * Refresh token is stored in an httpOnly cookie managed by the backend.
 */
export const useAuthStore = create<AuthState>((set) => ({
  accessToken: null,
  user: null,
  pendingVerificationEmail: null,
  isInitialized: false,
  setAuth: (accessToken, user) =>
    set({
      accessToken,
      user,
      pendingVerificationEmail: null,
      isInitialized: true,
    }),
  setPendingVerificationEmail: (email) =>
    set({ pendingVerificationEmail: email }),
  setInitialized: (initialized) => set({ isInitialized: initialized }),
  clearAuth: () =>
    set({
      accessToken: null,
      user: null,
      isInitialized: true,
    }),
}));
