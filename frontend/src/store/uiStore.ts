import { create } from "zustand";

export type ToastVariant = "success" | "error" | "info";

export interface ToastItem {
  id: string;
  title: string;
  description?: string;
  variant: ToastVariant;
}

interface UIState {
  isDarkMode: boolean;
  toggleDarkMode: () => void;
  setDarkMode: (value: boolean) => void;
  toasts: ToastItem[];
  addToast: (toast: Omit<ToastItem, "id">) => string;
  removeToast: (id: string) => void;
  clearToasts: () => void;
}

function getInitialDarkMode(): boolean {
  if (typeof window === "undefined") return false;
  try {
    const saved = window.localStorage.getItem("seniorse-theme");
    if (saved === "dark") {
      document.documentElement.classList.add("dark");
      return true;
    }
    if (saved === "light") {
      document.documentElement.classList.remove("dark");
      return false;
    }
  } catch {
    // Ignore storage errors in restricted environments
  }
  return false;
}

export const useUIStore = create<UIState>((set) => ({
  isDarkMode: getInitialDarkMode(),
  toggleDarkMode: () =>
    set((state) => {
      const next = !state.isDarkMode;
      if (typeof document !== "undefined") {
        document.documentElement.classList.toggle("dark", next);
      }
      try {
        window.localStorage.setItem("seniorse-theme", next ? "dark" : "light");
      } catch {
        // Ignore storage errors
      }
      return { isDarkMode: next };
    }),
  setDarkMode: (value: boolean) =>
    set(() => {
      if (typeof document !== "undefined") {
        document.documentElement.classList.toggle("dark", value);
      }
      try {
        window.localStorage.setItem("seniorse-theme", value ? "dark" : "light");
      } catch {
        // Ignore storage errors
      }
      return { isDarkMode: value };
    }),
  toasts: [],
  addToast: (toast) => {
    const id = `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
    set((state) => ({
      toasts: [...state.toasts, { ...toast, id }],
    }));
    if (typeof window !== "undefined") {
      window.setTimeout(() => {
        set((state) => ({
          toasts: state.toasts.filter((t) => t.id !== id),
        }));
      }, 4000);
    }
    return id;
  },
  removeToast: (id) =>
    set((state) => ({
      toasts: state.toasts.filter((t) => t.id !== id),
    })),
  clearToasts: () => set({ toasts: [] }),
}));
