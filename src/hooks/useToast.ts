import { create } from "zustand";
import type { ReactNode } from "react";

export type ToastType = "success" | "error" | "warning" | "info";

export interface ToastItem {
  id: string;
  type: ToastType;
  title: string;
  description?: string;
  duration?: number;
  action?: {
    label: string;
    onClick: () => void;
  };
  icon?: ReactNode;
}

interface ToastStore {
  toasts: ToastItem[];
  addToast: (toast: Omit<ToastItem, "id">) => void;
  removeToast: (id: string) => void;
  clearAll: () => void;
}

const generateId = () =>
  typeof crypto !== "undefined" && "randomUUID" in crypto
    ? crypto.randomUUID()
    : Math.random().toString(36).substring(2, 9);

export const useToastStore = create<ToastStore>((set) => ({
  toasts: [],
  addToast: (toast) => {
    const id = generateId();
    const duration = toast.duration ?? 4000;
    set((state) => ({ toasts: [...state.toasts, { ...toast, id }] }));
    if (duration > 0) {
      setTimeout(() => {
        set((state) => ({
          toasts: state.toasts.filter((t) => t.id !== id),
        }));
      }, duration);
    }
  },
  removeToast: (id) =>
    set((state) => ({
      toasts: state.toasts.filter((t) => t.id !== id),
    })),
  clearAll: () => set({ toasts: [] }),
}));

export function useToast() {
  const { addToast, removeToast, clearAll, toasts } = useToastStore();

  return {
    toasts,
    removeToast,
    clearAll,
    success: (title: string, description?: string, options?: Partial<Omit<ToastItem, "id" | "type" | "title" | "description">>) =>
      addToast({ type: "success", title, description, ...options }),
    error: (title: string, description?: string, options?: Partial<Omit<ToastItem, "id" | "type" | "title" | "description">>) =>
      addToast({ type: "error", title, description, ...options }),
    warning: (title: string, description?: string, options?: Partial<Omit<ToastItem, "id" | "type" | "title" | "description">>) =>
      addToast({ type: "warning", title, description, ...options }),
    info: (title: string, description?: string, options?: Partial<Omit<ToastItem, "id" | "type" | "title" | "description">>) =>
      addToast({ type: "info", title, description, ...options }),
  };
}
