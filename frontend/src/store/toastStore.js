import { create } from "zustand";

export const useToastStore = create((set, get) => ({
  toasts: [],

  addToast: ({ title, message, type = "success", duration = 3500, action = null }) => {
    const id = Date.now() + Math.random().toString(36).substring(2, 9);
    const newToast = { id, title, message, type, duration, action };

    set((state) => ({
      toasts: [...state.toasts, newToast],
    }));

    if (duration > 0) {
      setTimeout(() => {
        get().removeToast(id);
      }, duration);
    }
    return id;
  },

  removeToast: (id) => {
    set((state) => ({
      toasts: state.toasts.filter((t) => t.id !== id),
    }));
  },

  success: (title, message, action = null) => {
    return get().addToast({ title, message, type: "success", action });
  },

  error: (title, message) => {
    return get().addToast({ title, message, type: "error" });
  },

  info: (title, message, action = null) => {
    return get().addToast({ title, message, type: "info", action });
  },
}));

export const toast = {
  success: (title, message, action) => useToastStore.getState().success(title, message, action),
  error: (title, message) => useToastStore.getState().error(title, message),
  info: (title, message, action) => useToastStore.getState().info(title, message, action),
};
