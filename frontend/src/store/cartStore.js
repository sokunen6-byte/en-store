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
      return false;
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
      return true;
    } catch (err) {
      console.error("Failed to add to cart:", err);
      return false;
    }
  },

  updateQuantity: async (lineId, quantity) => {
    try {
      const res = await api.patch(`/basket/items/${lineId}/`, { quantity });
      set({
        cart: res.data,
        totalItems: res.data.total_items || 0,
      });
    } catch (err) {
      console.error("Failed to update quantity:", err);
    }
  },

  removeFromCart: async (lineId) => {
    try {
      const res = await api.delete(`/basket/items/${lineId}/`);
      set({
        cart: res.data,
        totalItems: res.data.total_items || 0,
      });
    } catch (err) {
      console.error("Failed to remove item:", err);
    }
  },

  clearCart: () => {
    set({ cart: null, totalItems: 0 });
  },
}));
