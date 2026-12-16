/**
 * Boutique Application Configuration & Constants
 */

export const API_BASE_URL =
  import.meta.env.VITE_API_BASE_URL || "http://127.0.0.1:8000/api";

export const API_ORIGIN = API_BASE_URL.replace(/\/api\/?$/, "");

export const APP_CONFIG = {
  name: "EnStore",
  tagline: "Curated Luxury & Minimalist Essentials",
  currency: {
    symbol: "$",
    code: "USD",
  },
  contact: {
    email: "support@enstore.com",
    phone: "+1 (800) 555-0199",
    address: "123 Fashion Blvd, Suite 400, New York, NY 10001",
  },
  social: {
    instagram: "https://instagram.com",
    twitter: "https://twitter.com",
    facebook: "https://facebook.com",
  },
  pagination: {
    defaultPageSize: 12,
  },
};

export const ROUTES = {
  HOME: "/",
  PRODUCTS: "/products",
  PRODUCT_DETAIL: (id = ":id") => `/products/${id}`,
  CART: "/cart",
  CHECKOUT: "/checkout",
  ORDER_SUCCESS: (id = ":id") => `/order-success/${id}`,
  ORDERS: "/orders",
  LOGIN: "/login",
  REGISTER: "/register",
  ABOUT: "/about-us",
  CONTACT: "/contact-us",
};
