import { create } from "zustand";
import api from "../services/api";
import { useCartStore } from "./cartStore";
import { clearTokens, getToken, setTokens } from "../utils/tokenStorage";

export const useAuthStore = create((set) => ({
  user: null,
  isAuthenticated: !!getToken("access_token"),
  loading: false,
  error: null,

  clearError: () => set({ error: null }),

  login: async (email, password, rememberMe = false) => {
    set({ loading: true, error: null });
    try {
      const response = await api.post("/auth/login/", {
        email,
        password,
        remember_me: Boolean(rememberMe),
      });
      const { access, refresh } = response.data;
      setTokens(access, refresh, rememberMe);

      // Fetch user profile
      const userRes = await api.get("/auth/me/");
      set({ user: userRes.data, isAuthenticated: true, loading: false });

      // Fetch user's cart
      useCartStore.getState().fetchCart();

      return { success: true };
    } catch (err) {
      const msg = err.response?.data?.detail || "Invalid email or password";
      set({ error: msg, loading: false });
      return { success: false, error: msg };
    }
  },

  register: async (userData) => {
    set({ loading: true, error: null });
    try {
      await api.post("/auth/register/", userData);
      // Automatically log in after registration
      return await useAuthStore
        .getState()
        .login(userData.email, userData.password, true);
    } catch (err) {
      const data = err.response?.data;
      const msg =
        data?.password?.[0] ||
        data?.email?.[0] ||
        data?.first_name?.[0] ||
        data?.detail ||
        "Registration failed. Please try again.";
      set({ error: msg, loading: false });
      return { success: false, error: msg };
    }
  },

  fetchProfile: async () => {
    if (!getToken("access_token")) return;
    try {
      const res = await api.get("/auth/me/");
      set({ user: res.data, isAuthenticated: true });
    } catch {
      set({ user: null, isAuthenticated: false });
    }
  },

  logout: () => {
    clearTokens();
    set({ user: null, isAuthenticated: false });
    useCartStore.getState().clearCart();
  },
}));
