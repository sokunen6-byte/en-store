import { create } from "zustand";
import api from "../services/api";
import { getToken } from "../utils/tokenStorage";

export const useCartStore = create((set) => ({
  cart: null,
  totalItems: 0,
  loading: false,

  fetchCart: async () => {
    if (!getToken("access_token")) {
      set({ cart: null, totalItems: 0, loading: false });
      return;
    }
    set({ loading: true });
    try {
      const res = await api.get("/basket/");
      set({
        cart: res.data,
        totalItems: res.data.total_items || 0,
        loading: false,
      });
    } catch {
      set({ loading: false });
    }
  },

  addToCart: async (productId, quantity = 1) => {
    if (!getToken("access_token")) {
      return { ok: false, error: "Please sign in to add items to your cart." };
    }
    try {
      const res = await api.post("/basket/", {
        product_id: productId,
        quantity,
      });
      set({
        cart: res.data,
        totalItems: res.data.total_items || 0,
      });
      return { ok: true, error: null };
    } catch (err) {
      console.error("Failed to add to cart:", err);
      const data = err.response?.data;
      const msg =
        data?.error ||
        data?.detail ||
        data?.quantity?.[0] ||
        data?.product_id?.[0] ||
        "Could not add item. Please try again.";
      return { ok: false, error: msg };
    }
  },

  updateQuantity: async (lineId, quantity) => {
    try {
      const res = await api.patch(`/basket/items/${lineId}/`, { quantity });
      set({
        cart: res.data,
        totalItems: res.data.total_items || 0,
      });
      return { ok: true, error: null };
    } catch (err) {
      console.error("Failed to update quantity:", err);
      const data = err.response?.data;
      const msg =
        data?.error ||
        data?.detail ||
        data?.quantity?.[0] ||
        "Could not update quantity. Please try again.";
      return { ok: false, error: msg };
    }
  },

  removeFromCart: async (lineId) => {
    try {
      const res = await api.delete(`/basket/items/${lineId}/`);
      set({
        cart: res.data,
        totalItems: res.data.total_items || 0,
      });
      return { ok: true, error: null };
    } catch (err) {
      console.error("Failed to remove item:", err);
      const msg =
        err.response?.data?.error ||
        err.response?.data?.detail ||
        "Could not remove item. Please try again.";
      return { ok: false, error: msg };
    }
  },

  clearCart: () => {
    set({ cart: null, totalItems: 0 });
  },
}));
