import React, { Suspense, lazy } from "react";
import { Routes, Route } from "react-router-dom";
import MainLayout from "../layouts/MainLayout";
import ProtectedRoute from "./ProtectedRoute";
import useScrollToTop from "../hooks/useScrollToTop";

// Lazy-loaded Page Views for smaller initial bundle
const HomePage = lazy(() => import("../pages/HomePage/HomePage"));
const ProductsPage = lazy(() => import("../pages/ProductsPage/ProductsPage"));
const ProductDetailPage = lazy(() => import("../pages/ProductDetailPage/ProductDetailPage"));
const CartPage = lazy(() => import("../pages/CartPage/CartPage"));
const CheckoutPage = lazy(() => import("../pages/CheckoutPage/CheckoutPage"));
const OrderSuccessPage = lazy(() => import("../pages/OrderSuccessPage/OrderSuccessPage"));
const OrdersPage = lazy(() => import("../pages/OrdersPage/OrdersPage"));
const Login = lazy(() => import("../components/Login/Login"));
const Register = lazy(() => import("../components/Register/Register"));
const AboutUsPage = lazy(() => import("../pages/AboutUsPage/AboutUsPage"));
const ContactUsPage = lazy(() => import("../pages/ContactUsPage/ContactUsPage"));

function RouteFallback() {
  return (
    <div className="container-page flex min-h-[50vh] items-center justify-center py-16">
      <div className="h-8 w-8 animate-spin rounded-full border-2 border-(--border-subtle) border-t-(--accent-highlight)" />
    </div>
  );
}

/**
 * Application routing configuration
 */
export default function AppRoutes() {
  useScrollToTop();

  return (
    <Suspense fallback={<RouteFallback />}>
      <Routes>
      <Route element={<MainLayout />}>
        <Route path="/" element={<HomePage />} />
        <Route path="/products" element={<ProductsPage />} />
        <Route path="/products/:id" element={<ProductDetailPage />} />
        <Route path="/cart" element={<CartPage />} />
        <Route path="/payment" element={<CartPage />} />
        <Route
          path="/checkout"
          element={
            <ProtectedRoute>
              <CheckoutPage />
            </ProtectedRoute>
          }
        />
        <Route
          path="/order-success/:id"
          element={
            <ProtectedRoute>
              <OrderSuccessPage />
            </ProtectedRoute>
          }
        />
        <Route
          path="/orders"
          element={
            <ProtectedRoute>
              <OrdersPage />
            </ProtectedRoute>
          }
        />
        <Route path="/login" element={<Login />} />
        <Route path="/register" element={<Register />} />
        <Route path="/about-us" element={<AboutUsPage />} />
        <Route path="/contact-us" element={<ContactUsPage />} />
        {/* Fallback to Home */}
        <Route path="*" element={<HomePage />} />
      </Route>
    </Routes>
    </Suspense>
  );
}
