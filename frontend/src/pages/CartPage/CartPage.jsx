import React, { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import {
  ArrowRight,
  ChevronRight,
  Minus,
  Plus,
  ShieldCheck,
  ShoppingBag,
  Trash2,
  Truck,
  Lock,
  LogIn,
  UserPlus,
  Eye,
  MapPin,
  CreditCard,
  CheckCircle2,
  AlertCircle,
  Banknote,
  QrCode,
  RefreshCw,
  Phone,
  Building,
  FileText,
  UserCheck,
} from "lucide-react";
import api from "../../services/api";
import { useCartStore } from "../../store/cartStore";
import { useAuthStore } from "../../store/authStore";
import { toast } from "../../store/toastStore";
import { useTranslation } from "../../hooks/useTranslation";
import ProductImage from "../../components/ProductImage/ProductImage";
import BakongQRModal from "../../components/BakongQRModal/BakongQRModal";
import CreditCardForm from "../../components/CreditCardForm/CreditCardForm";
import ProvinceCombobox from "../../components/ProvinceCombobox/ProvinceCombobox";
import "./CartPage.css";
import styles from "./CartPage.module.css";
const _pageRoot = styles.pageRoot;

const FREE_DELIVERY_THRESHOLD = 50;

export default function CartPage() {
  const { t } = useTranslation();
  const { cart, loading, fetchCart, updateQuantity, removeFromCart, clearCart } =
    useCartStore();
  const { isAuthenticated, user } = useAuthStore();
  const navigate = useNavigate();

  const userFullName = user?.first_name
    ? `${user.first_name} ${user.last_name || ""}`.trim()
    : "";

  // Saved addresses list for optional quick-fill
  const [savedAddresses, setSavedAddresses] = useState([]);
  const [activeAddressId, setActiveAddressId] = useState(null);
  const [addressDirty, setAddressDirty] = useState(true);

  // Delivery Form State (Direct Inputs filled by user)
  const [deliveryForm, setDeliveryForm] = useState({
    fullName: userFullName || "",
    phone: "",
    email: user?.email || "",
    city: "Phnom Penh",
    district: "",
    sangkat: "",
    streetAddress: "",
    buildingUnit: "",
    postalCode: "12000",
    deliveryNotes: "",
  });

  // Payment State
  const [paymentMethod, setPaymentMethod] = useState("khqr");
  const [isQRModalOpen, setIsQRModalOpen] = useState(false);
  const [qrAddressId, setQrAddressId] = useState(null);
  const [placingOrder, setPlacingOrder] = useState(false);
  const [orderError, setOrderError] = useState(null);

  // Credit Card State
  const [cardData, setCardData] = useState({
    name: userFullName ? userFullName.toUpperCase() : "",
    number: "",
    expiry: "",
    cvv: "",
  });

  const handleCardChange = (field, val) => {
    setCardData((prev) => ({ ...prev, [field]: val }));
  };

  const updateDeliveryField = (field, value) => {
    setDeliveryForm((prev) => ({ ...prev, [field]: value }));
    setAddressDirty(true);
  };

  // Sync user profile fields once user loads asynchronously (e.g., on page reload)
  const userKey = user ? `${user.id || ""}|${user.email || ""}|${userFullName}` : "";
  const [syncedUserKey, setSyncedUserKey] = useState(userKey);
  if (user && userKey !== syncedUserKey) {
    setSyncedUserKey(userKey);
    setDeliveryForm((prev) => ({
      ...prev,
      fullName: prev.fullName || userFullName,
      email: prev.email || user.email || "",
    }));
    if (userFullName) {
      setCardData((prev) => ({
        ...prev,
        name: prev.name || userFullName.toUpperCase(),
      }));
    }
  }

  // Initial cart fetch
  useEffect(() => {
    fetchCart();
  }, [fetchCart]);

  // Load existing saved addresses when authenticated for optional quick-fill
  useEffect(() => {
    let ignore = false;
    if (!isAuthenticated) return;

    api
      .get("/addresses/")
      .then((res) => {
        if (ignore) return;
        const list = Array.isArray(res.data) ? res.data : (res.data?.results || []);
        setSavedAddresses(list);
      })
      .catch((err) => {
        console.error("Failed to load addresses:", err);
        if (!ignore) setSavedAddresses([]);
      });

    return () => {
      ignore = true;
    };
  }, [isAuthenticated]);

  // Handle auto-fill from saved address
  const handleSelectSavedAddress = (e) => {
    const addrId = e.target.value;
    if (!addrId) {
      setActiveAddressId(null);
      setAddressDirty(true);
      return;
    }
    const found = savedAddresses.find((a) => String(a.id) === String(addrId));
    if (found) {
      setActiveAddressId(found.id);
      setAddressDirty(false);
      setDeliveryForm((prev) => ({
        ...prev,
        fullName: found.name || prev.fullName,
        streetAddress: found.address1 || "",
        city: found.city || "Phnom Penh",
        postalCode: found.zip_code || "12000",
      }));
      toast.info(
        "Address Populated",
        "Saved address details filled below. You can customize any field."
      );
    }
  };

  // Execute order creation with Django backend
  const executeOrderCreation = async (addressId) => {
    setPlacingOrder(true);
    setOrderError(null);
    try {
      const targetAddressId = addressId || activeAddressId;
      if (!targetAddressId) {
        throw new Error("Missing delivery address ID");
      }

      const res = await api.post("/orders/checkout/", {
        shipping_address_id: targetAddressId,
        billing_address_id: targetAddressId,
      });

      clearCart();
      toast.success(
        t("cartToasts.orderConfirmedTitle"),
        t("cartToasts.orderConfirmedDesc", { id: res.data.id })
      );
      navigate(`/order-success/${res.data.id}`);
    } catch (err) {
      const msg =
        err.response?.data?.error ||
        t("cartToasts.orderPlaceFailed");
      setOrderError(msg);
      toast.error(t("cartToasts.orderFailedTitle"), msg);
    } finally {
      setPlacingOrder(false);
    }
  };

  // Main Pay / Checkout handler
  const handleProceedPayment = async () => {
    if (!isAuthenticated) {
      toast.info(
        t("cartToasts.signInTitle"),
        t("cartToasts.signInDesc")
      );
      navigate("/login?redirect=/cart");
      return;
    }

    // Validate the direct delivery inputs
    const { fullName, phone, city, streetAddress } = deliveryForm;

    if (!fullName.trim()) {
      toast.error(t("cartToasts.nameRequiredTitle"), t("cartToasts.nameRequiredDesc"));
      setOrderError(t("cartToasts.nameRequiredDesc"));
      return;
    }

    if (!phone.trim()) {
      toast.error(t("cartToasts.phoneRequiredTitle"), t("cartToasts.phoneRequiredDesc"));
      setOrderError(t("cartToasts.phoneRequiredDesc"));
      return;
    }

    if (!streetAddress.trim()) {
      toast.error(t("cartToasts.streetRequiredTitle"), t("cartToasts.streetRequiredDesc"));
      setOrderError(t("cartToasts.streetRequiredDesc"));
      return;
    }

    if (!city.trim()) {
      toast.error(t("cartToasts.cityRequiredTitle"), t("cartToasts.cityRequiredDesc"));
      setOrderError(t("cartToasts.cityRequiredDesc"));
      return;
    }

    if (paymentMethod === "card") {
      if (!cardData.name || !cardData.number || !cardData.expiry || !cardData.cvv) {
        toast.error(t("cartToasts.cardIncompleteTitle"), t("cartToasts.cardIncompleteDesc"));
        setOrderError(t("cartToasts.cardIncompleteDesc"));
        return;
      }
    }

    // Save/create address (reusing unchanged saved address) and proceed with checkout
    setPlacingOrder(true);
    setOrderError(null);
    try {
      let targetAddressId = activeAddressId;
      if (!targetAddressId || addressDirty) {
        const addressPayload = {
          name: `${fullName.trim()}${phone.trim() ? ` (${phone.trim()})` : ""}`.slice(0, 60),
          address1: streetAddress.trim().slice(0, 60),
          address2: [
            deliveryForm.sangkat.trim() ? `Sangkat ${deliveryForm.sangkat.trim()}` : null,
            deliveryForm.district.trim() ? `Khan ${deliveryForm.district.trim()}` : null,
            deliveryForm.buildingUnit.trim() ? `Unit: ${deliveryForm.buildingUnit.trim()}` : null,
            deliveryForm.deliveryNotes.trim() ? `Note: ${deliveryForm.deliveryNotes.trim()}` : null,
          ]
            .filter(Boolean)
            .join(", ")
            .slice(0, 60),
          city: city.trim().slice(0, 60),
          zip_code: (deliveryForm.postalCode.trim() || "12000").slice(0, 12),
          country: "cam",
        };

        const addrRes = await api.post("/addresses/", addressPayload);
        targetAddressId = addrRes.data.id;
        setActiveAddressId(targetAddressId);
        setAddressDirty(false);
      }

      if (paymentMethod === "khqr") {
        setPlacingOrder(false);
        setQrAddressId(targetAddressId);
        setIsQRModalOpen(true);
        return;
      }

      await executeOrderCreation(targetAddressId);
    } catch (err) {
      console.error("Failed to prepare address/order:", err);
      const msg =
        err.response?.data?.error ||
        t("cartToasts.saveAddressFailed");
      setOrderError(msg);
      toast.error(t("cartToasts.orderFailedTitle"), msg);
      setPlacingOrder(false);
    }
  };

  // Loading skeleton
  if (loading && !cart) {
    return (
      <div className="container-page py-16">
        <div className="mb-8 h-10 w-56 animate-pulse rounded-xl bg-(--bg-surface-elevated)" />
        <div className="grid gap-8 lg:grid-cols-3">
          <div className="space-y-4 lg:col-span-2">
            {[...Array(3)].map((_, i) => (
              <div key={i} className="skeleton h-32 rounded-[1.4rem]" />
            ))}
          </div>
          <div className="skeleton h-80 rounded-[1.4rem]" />
        </div>
      </div>
    );
  }

  const lines = cart?.lines || [];

  // Empty Cart State
  if (lines.length === 0) {
    if (!isAuthenticated) {
      return (
        <div className="container-page flex flex-col items-center justify-center py-24 text-center">
          <span className="flex h-20 w-20 items-center justify-center rounded-full border border-(--border-subtle) bg-(--bg-surface) text-(--accent-highlight) shadow-(--shadow-card)">
            <Lock className="h-9 w-9 stroke-1" />
          </span>
          <span className="eyebrow mt-6 flex items-center justify-center gap-1.5">
            <Eye className="h-3 w-3 text-(--accent-highlight)" />
            {t("cart.guestEyebrow")}
          </span>
          <h1 className="mt-2 text-3xl font-semibold text-(--text-primary) sm:text-4xl">
            {t("cart.guestTitle")}
          </h1>
          <p className="mt-3 max-w-md text-sm leading-relaxed text-(--text-muted)">
            {t("cart.guestDesc")}
          </p>
          <div className="mt-7 flex flex-col gap-3 sm:flex-row">
            <Link to="/login?redirect=/cart" className="btn btn-primary">
              <LogIn className="h-4 w-4" />
              {t("cart.signInAccount")}
            </Link>
            <Link to="/register?redirect=/cart" className="btn btn-outline">
              <UserPlus className="h-4 w-4" />
              {t("cart.createAccount")}
            </Link>
            <Link to="/products" className="btn btn-outline">
              {t("cart.browseCollection")}
            </Link>
          </div>
        </div>
      );
    }

    return (
      <div className="container-page flex flex-col items-center justify-center py-24 text-center">
        <span className="flex h-20 w-20 items-center justify-center rounded-full border border-(--border-subtle) bg-(--bg-surface) text-(--text-muted) shadow-(--shadow-card)">
          <ShoppingBag className="h-9 w-9 stroke-1" />
        </span>
        <span className="eyebrow mt-6">{t("cart.emptyEyebrow")}</span>
        <h1 className="mt-2 text-3xl font-semibold text-(--text-primary) sm:text-4xl">
          {t("cart.emptyTitle")}
        </h1>
        <p className="mt-3 max-w-sm text-sm leading-relaxed text-(--text-muted)">
          {t("cart.emptyDesc")}
        </p>
        <div className="mt-7 flex flex-col gap-3 sm:flex-row">
          <Link to="/products" className="btn btn-primary">
            {t("cart.browseCollection")}
            <ArrowRight className="h-4 w-4" />
          </Link>
          <Link to="/" className="btn btn-outline">
            {t("cart.backHome")}
          </Link>
        </div>
      </div>
    );
  }

  const subtotal = parseFloat(cart?.total_price || 0);
  const remaining = Math.max(0, FREE_DELIVERY_THRESHOLD - subtotal);
  const progress = Math.min(100, (subtotal / FREE_DELIVERY_THRESHOLD) * 100);
  const itemCount = cart?.total_items || 0;
  const khrAmount = Math.round(subtotal * 4100);

  return (
    <div className="container-page py-8 sm:py-10 transition-colors duration-200">
      {/* Breadcrumb */}
      <nav className="flex items-center gap-1.5 text-[11px] font-semibold text-(--text-muted)">
        <Link to="/" className="transition-colors hover:text-(--accent-highlight)">
          {t("common.home")}
        </Link>
        <ChevronRight className="h-3 w-3" />
        <span className="text-(--text-secondary)">{t("cart.breadcrumb")}</span>
      </nav>

      {/* Header */}
      <div className="mt-4 flex flex-col justify-between gap-3 sm:flex-row sm:items-end">
        <div>
          <span className="eyebrow">{t("cart.eyebrow")}</span>
          <h1 className="mt-1 text-3xl font-semibold tracking-[-0.03em] text-(--text-primary) sm:text-4xl">
            {t("cart.title")}
          </h1>
        </div>
        <div className="flex items-center gap-2 text-xs font-semibold text-(--text-muted)">
          <span className="inline-flex items-center gap-1 rounded-full bg-(--bg-surface-elevated) px-3 py-1 font-bold text-(--text-primary)">
            {itemCount} {itemCount === 1 ? t("common.item") : t("common.items")}
          </span>
          <span>·</span>
          <span className="text-(--success) font-bold flex items-center gap-1">
            <ShieldCheck className="h-4 w-4" />
            {t("cart.verifiedSecure")}
          </span>
        </div>
      </div>

      {orderError && (
        <div className="mt-5 flex items-center gap-2.5 rounded-2xl border border-red-500/25 bg-red-500/10 p-4 text-xs font-medium text-red-500">
          <AlertCircle className="h-4 w-4 shrink-0" />
          <span>{orderError}</span>
        </div>
      )}

      {/* Main Grid: Left side content + Right side Payment & Summary */}
      <div className="mt-8 grid items-start gap-8 lg:grid-cols-[1.45fr_1.05fr] xl:gap-10">
        <div className="space-y-8">
          {/* ── 1. Items Section ───────────────────────────── */}
          <section className="rounded-3xl border border-(--border-subtle) bg-(--bg-surface) p-5 sm:p-7 shadow-(--shadow-card) space-y-5">
            <div className="flex items-center justify-between border-b border-(--border-subtle) pb-4">
              <div className="flex items-center gap-2.5">
                <ShoppingBag className="h-5 w-5 text-(--accent-highlight)" />
                <h2 className="text-base font-bold text-(--text-primary)">
                  {t("cart.yourBag", { count: itemCount })}
                </h2>
              </div>
              <Link
                to="/products"
                className="text-xs font-bold text-(--accent-highlight) hover:underline flex items-center gap-1"
              >
                {t("cart.addMore")}
              </Link>
            </div>

            <div className="space-y-3.5">
              {lines.map((line) => {
                const product = line.product;

                return (
                  <div
                    key={line.id}
                    className="cart-item-row flex flex-col gap-4 rounded-2xl border border-(--border-subtle) bg-(--bg-surface-muted) p-4 sm:flex-row sm:items-center sm:justify-between"
                  >
                    {/* Product Media & Title */}
                    <div className="flex min-w-0 items-center gap-4">
                      <Link
                        to={`/products/${product?.id}`}
                        className="flex h-20 w-20 shrink-0 items-center justify-center overflow-hidden rounded-xl border border-(--border-subtle) bg-(--bg-surface) p-2"
                      >
                        <ProductImage
                          product={product}
                          alt={product?.name}
                          placeholderLabel=""
                          className="max-h-full max-w-full object-contain"
                        />
                      </Link>

                      <div className="min-w-0">
                        {product?.tags?.length > 0 && (
                          <p className="mb-0.5 text-[9px] font-extrabold uppercase tracking-[0.14em] text-(--accent-highlight)">
                            {product.tags[0].name}
                          </p>
                        )}
                        <Link
                          to={`/products/${product?.id}`}
                          className="line-clamp-2 text-sm font-bold leading-snug text-(--text-primary) transition-colors hover:text-(--accent-highlight)"
                        >
                          {product?.name}
                        </Link>
                        <p className="mt-1 text-xs font-semibold text-(--text-muted)">
                          ${parseFloat(product?.price || 0).toFixed(2)} {t("common.each")}
                        </p>
                      </div>
                    </div>

                    {/* Quantity & Delete Controls */}
                    <div className="flex items-center justify-between gap-4 border-t border-(--border-subtle) pt-3 sm:justify-end sm:border-0 sm:pt-0">
                      <div className="flex items-center rounded-full border border-(--border-subtle) bg-(--bg-surface) p-1">
                        <button
                          type="button"
                          onClick={async () => {
                            const { ok, error } = await updateQuantity(line.id, line.quantity - 1);
                            if (!ok) toast.error("Update failed", error);
                          }}
                          disabled={line.quantity <= 1}
                          aria-label="Decrease quantity"
                          className="flex h-7 w-7 items-center justify-center rounded-full text-(--text-muted) transition-colors hover:bg-(--bg-surface-elevated) hover:text-(--text-primary) disabled:opacity-30 cursor-pointer"
                        >
                          <Minus className="h-3 w-3" />
                        </button>
                        <span className="w-8 text-center text-xs font-extrabold text-(--text-primary)">
                          {line.quantity}
                        </span>
                        <button
                          type="button"
                          onClick={async () => {
                            const { ok, error } = await updateQuantity(line.id, line.quantity + 1);
                            if (!ok) toast.error("Update failed", error);
                          }}
                          aria-label="Increase quantity"
                          className="flex h-7 w-7 items-center justify-center rounded-full text-(--text-muted) transition-colors hover:bg-(--bg-surface-elevated) hover:text-(--text-primary) cursor-pointer"
                        >
                          <Plus className="h-3 w-3" />
                        </button>
                      </div>

                      <span className="min-w-[4.5rem] text-right text-sm font-extrabold text-(--text-primary)">
                        ${(parseFloat(product?.price || 0) * line.quantity).toFixed(2)}
                      </span>

                      <button
                        type="button"
                        onClick={async () => {
                          const { ok, error } = await removeFromCart(line.id);
                          if (ok) {
                            toast.info(
                              "Removed from cart",
                              `"${line.product?.name || "Item"}" was removed from your basket.`
                            );
                          } else {
                            toast.error("Could not remove item", error);
                          }
                        }}
                        title="Remove item"
                        aria-label={`Remove ${product?.name || "item"}`}
                        className="flex h-8 w-8 items-center justify-center rounded-full text-(--text-muted) transition-all hover:bg-red-500/10 hover:text-red-500 cursor-pointer"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          </section>

          {/* ── 2. Delivery Location & Shipping Address (DIRECT INPUTS) ── */}
          <section className="delivery-section rounded-3xl border border-(--border-subtle) bg-(--bg-surface) shadow-(--shadow-card) overflow-hidden">
            {/* Section Header */}
            <div className="delivery-section-header flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 px-6 py-5">
              <div className="flex items-center gap-3">
                <span className="delivery-header-icon flex h-10 w-10 items-center justify-center rounded-2xl">
                  <MapPin className="h-5 w-5" />
                </span>
                <div>
                  <h2 className="text-base font-bold text-(--text-primary)">
                    {t("cart.deliveryTitle")}
                  </h2>
                  <p className="text-[11px] text-(--text-muted) mt-0.5">
                    {t("cart.deliverySub")}
                  </p>
                </div>
              </div>

              {/* Quick-fill from saved addresses */}
              {isAuthenticated && savedAddresses.length > 0 && (
                <div className="saved-addr-pill flex items-center gap-2 rounded-2xl border border-(--border-subtle) bg-(--bg-surface-muted) px-3 py-2">
                  <span className="text-[10px] font-extrabold uppercase tracking-wider text-(--accent-highlight) whitespace-nowrap">
                    {t("cart.quickFill")}
                  </span>
                  <select
                    value={activeAddressId || ""}
                    onChange={handleSelectSavedAddress}
                    className="text-xs font-semibold bg-transparent text-(--text-primary) focus:outline-none cursor-pointer min-w-0 max-w-[200px]"
                  >
                    <option value="">{t("cart.savedAddress")}</option>
                    {savedAddresses.map((addr) => (
                      <option key={addr.id} value={addr.id}>
                        {addr.name} · {addr.city}
                      </option>
                    ))}
                  </select>
                </div>
              )}
            </div>

            {!isAuthenticated ? (
              <div className="mx-6 mb-6 rounded-2xl border border-amber-500/25 bg-amber-500/10 p-5 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
                <div>
                  <h3 className="text-xs font-bold uppercase tracking-wider text-amber-600 dark:text-amber-400">
                    {t("cart.signInDeliveryTitle")}
                  </h3>
                  <p className="mt-1 text-xs text-(--text-muted)">
                    {t("cart.signInDeliveryDesc")}
                  </p>
                </div>
                <div className="flex shrink-0 items-center gap-2">
                  <Link to="/login?redirect=/cart" className="btn btn-primary btn-sm">
                    {t("nav.login")}
                  </Link>
                  <Link to="/register?redirect=/cart" className="btn btn-outline btn-sm">
                    {t("nav.register")}
                  </Link>
                </div>
              </div>
            ) : (
              <div className="px-6 pb-7 space-y-0">

                {/* ── STEP 1: Contact ───────────────────────────────── */}
                <div className="delivery-step">
                  <div className="delivery-step-label">
                    <span className="step-badge">1</span>
                    <span className="step-title">{t("cart.step1")}</span>
                  </div>

                  <div className="delivery-fields-grid grid grid-cols-1 gap-3.5">
                    {/* Full Name */}
                    <div className="delivery-field-wrap">
                      <label className="delivery-field-label">
                        <UserCheck className="delivery-field-icon" />
                        {t("cart.fullName")}
                        <span className="required-star">*</span>
                      </label>
                      <input
                        required
                        type="text"
                        placeholder={t("cart.fullNamePh")}
                        value={deliveryForm.fullName}
                        onChange={(e) => updateDeliveryField("fullName", e.target.value)}
                        className="delivery-input"
                      />
                    </div>

                    {/* Phone */}
                    <div className="delivery-field-wrap">
                      <label className="delivery-field-label">
                        <Phone className="delivery-field-icon" />
                        {t("cart.phone")}
                        <span className="required-star">*</span>
                      </label>
                      <div className="delivery-input-phone-wrap">
                        <span className="phone-prefix">🇰🇭 +855</span>
                        <input
                          required
                          type="tel"
                          placeholder="12 345 678"
                          value={deliveryForm.phone}
                          onChange={(e) => updateDeliveryField("phone", e.target.value)}
                          className="delivery-input phone-input"
                        />
                      </div>
                    </div>

                    {/* Email */}
                    <div className="delivery-field-wrap">
                      <label className="delivery-field-label">
                        <FileText className="delivery-field-icon" />
                        {t("cart.emailUpdates")}
                        <span className="optional-tag">{t("common.optional")}</span>
                      </label>
                      <input
                        type="email"
                        placeholder="sokha@example.com"
                        value={deliveryForm.email}
                        onChange={(e) =>
                          setDeliveryForm({ ...deliveryForm, email: e.target.value })
                        }
                        className="delivery-input"
                      />
                    </div>
                  </div>
                </div>

                {/* ── STEP 2: Province / District ───────────────────── */}
                <div className="delivery-step">
                  <div className="delivery-step-label">
                    <span className="step-badge">2</span>
                    <span className="step-title">{t("cart.step2")}</span>
                  </div>

                  <div className="delivery-fields-grid grid grid-cols-1 gap-3.5">
                    {/* City/Province Searchable Combobox */}
                    <div className="delivery-field-wrap">
                      <label className="delivery-field-label">
                        <MapPin className="delivery-field-icon" />
                        {t("cart.cityProvince")}
                        <span className="required-star">*</span>
                      </label>
                      <ProvinceCombobox
                        value={deliveryForm.city}
                        onChange={(selectedCity) =>
                          updateDeliveryField("city", selectedCity)
                        }
                      />
                    </div>

                    {/* District */}
                    <div className="delivery-field-wrap">
                      <label className="delivery-field-label">
                        {t("cart.district")}
                        <span className="required-star">*</span>
                      </label>
                      <input
                        required
                        type="text"
                        placeholder={t("cart.districtPh")}
                        value={deliveryForm.district}
                        onChange={(e) => updateDeliveryField("district", e.target.value)}
                        className="delivery-input"
                      />
                    </div>

                    {/* Sangkat */}
                    <div className="delivery-field-wrap">
                      <label className="delivery-field-label">
                        {t("cart.sangkat")}
                        <span className="required-star">*</span>
                      </label>
                      <input
                        required
                        type="text"
                        placeholder={t("cart.sangkatPh")}
                        value={deliveryForm.sangkat}
                        onChange={(e) => updateDeliveryField("sangkat", e.target.value)}
                        className="delivery-input"
                      />
                    </div>

                    {/* Postal Code */}
                    <div className="delivery-field-wrap">
                      <label className="delivery-field-label">
                        {t("cart.postalCode")}
                        <span className="optional-tag">{t("common.optional")}</span>
                      </label>
                      <input
                        type="text"
                        placeholder="12000"
                        value={deliveryForm.postalCode}
                        onChange={(e) => updateDeliveryField("postalCode", e.target.value)}
                        className="delivery-input"
                      />
                    </div>
                  </div>
                </div>

                {/* ── STEP 3: House & Street ────────────────────────── */}
                <div className="delivery-step">
                  <div className="delivery-step-label">
                    <span className="step-badge">3</span>
                    <span className="step-title">{t("cart.step3")}</span>
                  </div>

                  <div className="delivery-fields-grid grid grid-cols-1 gap-3.5">
                    <div className="delivery-field-wrap">
                      <label className="delivery-field-label">
                        <Building className="delivery-field-icon" />
                        {t("cart.streetAddress")}
                        <span className="required-star">*</span>
                      </label>
                      <input
                        required
                        type="text"
                        placeholder={t("cart.streetPh")}
                        value={deliveryForm.streetAddress}
                        onChange={(e) => updateDeliveryField("streetAddress", e.target.value)}
                        className="delivery-input"
                      />
                    </div>

                    <div className="delivery-field-wrap">
                      <label className="delivery-field-label">
                        {t("cart.aptUnit")}
                        <span className="optional-tag">{t("common.optional")}</span>
                      </label>
                      <input
                        type="text"
                        placeholder={t("cart.aptPh")}
                        value={deliveryForm.buildingUnit}
                        onChange={(e) => updateDeliveryField("buildingUnit", e.target.value)}
                        className="delivery-input"
                      />
                    </div>
                  </div>
                </div>

                {/* ── STEP 4: Delivery Instructions ────────────────── */}
                <div className="delivery-step delivery-step--last">
                  <div className="delivery-step-label">
                    <span className="step-badge step-badge--note">✎</span>
                    <span className="step-title">{t("cart.step4")}</span>
                  </div>

                  <div className="delivery-fields-grid">
                    <div className="delivery-field-wrap">
                      <label className="delivery-field-label">
                        <FileText className="delivery-field-icon" />
                        {t("cart.noteLandmark")}
                        <span className="optional-tag">{t("common.optional")}</span>
                      </label>
                      <input
                        type="text"
                        placeholder={t("cart.notePh")}
                        value={deliveryForm.deliveryNotes}
                        onChange={(e) => updateDeliveryField("deliveryNotes", e.target.value)}
                        className="delivery-input"
                      />
                    </div>
                  </div>
                </div>

              </div>
            )}
          </section>
        </div>

        {/* ── Right Column: Payment Method + Sticky Order Summary ─────────── */}
        <aside className="lg:sticky lg:top-24 space-y-6">
          {/* ── Payment Method Section ────────────────────── */}
          <section className="rounded-3xl border border-(--border-subtle) bg-(--bg-surface) p-5 sm:p-6 shadow-(--shadow-card) space-y-4">
            <div className="flex items-center justify-between border-b border-(--border-subtle) pb-3.5">
              <div className="flex items-center gap-2.5">
                <CreditCard className="h-5 w-5 text-(--accent-highlight)" />
                <div>
                  <h2 className="text-base font-bold text-(--text-primary)">
                    {t("cart.paymentTitle")}
                  </h2>
                  <p className="text-[11px] text-(--text-muted)">
                    {t("cart.paymentSub")}
                  </p>
                </div>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
              {/* Option A: ABA' QR (Default) */}
              <label
                onClick={() => setPaymentMethod("khqr")}
                className={`payment-option-card flex flex-col justify-between p-3.5 ${
                  paymentMethod === "khqr" ? "payment-option-card--active-khqr" : ""
                }`}
              >
                <div className="flex items-center justify-between mb-2.5">
                  <div className="h-7 px-2 rounded-md bg-[#E1251B] text-white flex items-center justify-center font-black text-[11px] tracking-wider">
                    KHQR
                  </div>
                  <input
                    type="radio"
                    name="cart_payment"
                    checked={paymentMethod === "khqr"}
                    onChange={() => setPaymentMethod("khqr")}
                    className="accent-[#E1251B]"
                  />
                </div>
                <div>
                  <p className="font-extrabold text-xs sm:text-sm text-(--text-primary) leading-tight">
                    {t("cart.khqrTitle")}
                  </p>
                  <p className="text-[10px] text-(--text-muted) mt-0.5 leading-snug">
                    {t("cart.khqrSub")}
                  </p>
                  <p className="text-[10px] text-emerald-600 dark:text-emerald-400 font-bold mt-1">
                    {t("cart.khqrHint")}
                  </p>
                </div>
              </label>

              {/* Option B: Credit / Debit Card */}
              <label
                onClick={() => setPaymentMethod("card")}
                className={`payment-option-card flex flex-col justify-between p-3.5 ${
                  paymentMethod === "card" ? "payment-option-card--active" : ""
                }`}
              >
                <div className="flex items-center justify-between mb-2.5">
                  <div className="flex items-center gap-1 text-(--accent-highlight)">
                    <CreditCard className="h-5 w-5" />
                  </div>
                  <input
                    type="radio"
                    name="cart_payment"
                    checked={paymentMethod === "card"}
                    onChange={() => setPaymentMethod("card")}
                    className="accent-(--accent-highlight)"
                  />
                </div>
                <div>
                  <p className="font-extrabold text-xs sm:text-sm text-(--text-primary) leading-tight">
                    {t("cart.cardTitle")}
                  </p>
                  <p className="text-[10px] text-(--text-muted) mt-0.5 leading-snug">
                    {t("cart.cardSub")}
                  </p>
                  <p className="text-[10px] text-(--text-muted) mt-1">
                    {t("cart.cardHint")}
                  </p>
                </div>
              </label>

              {/* Option C: Cash on Delivery */}
              <label
                onClick={() => setPaymentMethod("cod")}
                className={`payment-option-card flex flex-col justify-between p-3.5 ${
                  paymentMethod === "cod" ? "payment-option-card--active" : ""
                }`}
              >
                <div className="flex items-center justify-between mb-2.5">
                  <div className="h-7 w-7 rounded-md bg-emerald-500/10 text-emerald-600 flex items-center justify-center">
                    <Banknote className="h-4 w-4" />
                  </div>
                  <input
                    type="radio"
                    name="cart_payment"
                    checked={paymentMethod === "cod"}
                    onChange={() => setPaymentMethod("cod")}
                    className="accent-emerald-600"
                  />
                </div>
                <div>
                  <p className="font-extrabold text-xs sm:text-sm text-(--text-primary) leading-tight">
                    {t("cart.codTitle")}
                  </p>
                  <p className="text-[10px] text-(--text-muted) mt-0.5 leading-snug">
                    {t("cart.codSub")}
                  </p>
                  <p className="text-[10px] text-(--text-muted) mt-1">
                    {t("cart.codHint")}
                  </p>
                </div>
              </label>
            </div>

            {/* ABA QR Preview Highlight */}
            {paymentMethod === "khqr" && (
              <div className="rounded-2xl border border-red-500/20 bg-red-500/5 p-3.5 flex items-center justify-between">
                <div className="flex items-center gap-3">
                  <div className="h-9 w-9 rounded-xl bg-[#E1251B] text-white flex items-center justify-center font-black text-xs shrink-0">
                    ABA
                  </div>
                  <div>
                    <h4 className="text-xs font-bold text-(--text-primary)">
                      {t("cart.merchantLabel")}
                    </h4>
                    <p className="text-[11px] text-(--text-muted)">
                      {t("cart.khqrPreviewDesc")}
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={handleProceedPayment}
                  disabled={placingOrder}
                  className="btn btn-outline btn-sm text-xs font-bold cursor-pointer"
                >
                  <QrCode className="h-3.5 w-3.5 mr-1" />
                  {t("cart.viewQr")}
                </button>
              </div>
            )}

            {/* Credit Card Inline Form */}
            {paymentMethod === "card" && (
              <div className="pt-2 border-t border-(--border-subtle)">
                <CreditCardForm cardData={cardData} onChange={handleCardChange} />
              </div>
            )}
          </section>

          {/* ── Order Summary Card ────────────────────────── */}
          <div className="overflow-hidden rounded-3xl border border-(--border-subtle) bg-(--bg-surface) shadow-(--shadow-card)">
            <div className="border-b border-(--border-subtle) px-6 py-5">
              <h2 className="text-xl font-semibold text-(--text-primary)">
                {t("cart.summaryTitle")}
              </h2>
              <p className="mt-1 text-[11px] text-(--text-muted)">
                {t("cart.summarySub")}
              </p>
            </div>

            <div className="space-y-5 px-6 py-5">
              {/* Free delivery progress */}
              <div className="rounded-2xl border border-(--border-subtle) bg-(--bg-surface-muted) p-3.5">
                <div className="flex items-center gap-2 text-[11px] font-semibold text-(--text-secondary)">
                  <Truck className="h-4 w-4 shrink-0 text-(--accent-highlight)" />
                  {remaining > 0 ? (
                    <span>
                      {t("cart.addMoreForFree", { amount: remaining.toFixed(2) })}
                    </span>
                  ) : (
                    <span className="text-(--success) font-bold">
                      {t("cart.freeUnlocked")}
                    </span>
                  )}
                </div>
                <div className="mt-2.5 h-1.5 overflow-hidden rounded-full bg-(--border-subtle)">
                  <div
                    className="h-full rounded-full bg-(--accent-highlight) transition-all duration-500"
                    style={{ width: `${progress}%` }}
                  />
                </div>
              </div>

              {/* Price Breakdown */}
              <div className="space-y-2.5 text-sm">
                <div className="flex justify-between text-(--text-muted)">
                  <span>{t("cart.subtotal", { count: itemCount })}</span>
                  <span className="font-bold text-(--text-primary)">
                    ${subtotal.toFixed(2)}
                  </span>
                </div>
                <div className="flex justify-between text-(--text-muted)">
                  <span>{t("cart.estDelivery")}</span>
                  <span className={`font-bold ${remaining > 0 ? "text-(--text-primary)" : "text-(--success)"}`}>
                    {remaining > 0 ? t("cart.standard") : t("cart.free")}
                  </span>
                </div>
                <div className="flex justify-between text-(--text-muted)">
                  <span>{t("cart.tax")}</span>
                  <span className="font-bold text-(--text-primary)">
                    $0.00
                  </span>
                </div>
              </div>

              {/* Destination & Payment Recap Chips */}
              <div className="rounded-2xl border border-(--border-subtle) bg-(--bg-surface-elevated) p-3.5 space-y-2 text-xs">
                <div className="flex items-center justify-between">
                  <span className="text-[11px] font-medium text-(--text-muted) flex items-center gap-1.5">
                    <MapPin className="h-3.5 w-3.5 text-(--accent-highlight)" />
                    {t("cart.locationLabel")}
                  </span>
                  <span className="font-bold text-(--text-primary) truncate max-w-[170px] text-right">
                    {deliveryForm.fullName.trim()
                      ? `${deliveryForm.fullName.trim()} (${deliveryForm.city})`
                      : t("cart.fillDetails")}
                  </span>
                </div>
                {deliveryForm.phone.trim() && (
                  <div className="flex items-center justify-between">
                    <span className="text-[11px] font-medium text-(--text-muted) flex items-center gap-1.5">
                      <Phone className="h-3.5 w-3.5 text-(--accent-highlight)" />
                      {t("cart.phoneLabel")}
                    </span>
                    <span className="font-bold text-(--text-primary) text-right">
                      {deliveryForm.phone.trim()}
                    </span>
                  </div>
                )}
                <div className="flex items-center justify-between">
                  <span className="text-[11px] font-medium text-(--text-muted) flex items-center gap-1.5">
                    <CreditCard className="h-3.5 w-3.5 text-(--accent-highlight)" />
                    {t("cart.paymentLabel")}
                  </span>
                  <span className="font-bold text-(--text-primary) text-right">
                    {paymentMethod === "khqr"
                      ? t("cart.khqrTitle")
                      : paymentMethod === "card"
                      ? t("cart.cardTitle")
                      : t("cart.codTitle")}
                  </span>
                </div>
              </div>

              {/* Total */}
              <div className="border-t border-(--border-subtle) pt-4">
                <div className="flex items-baseline justify-between">
                  <span className="text-sm font-bold text-(--text-primary)">
                    {t("cart.totalAmount")}
                  </span>
                  <div className="text-right">
                    <span className="font-heading text-2xl sm:text-3xl font-semibold text-(--text-primary)">
                      ${subtotal.toFixed(2)}
                    </span>
                    <p className="text-[11px] font-bold text-[#E1251B] mt-0.5">
                      ៛ {khrAmount.toLocaleString()} KHR
                    </p>
                  </div>
                </div>
              </div>

              {/* Primary Action Button */}
              <button
                type="button"
                onClick={handleProceedPayment}
                disabled={placingOrder}
                className={`btn btn-block py-4 text-sm font-extrabold shadow-lg transition-all flex items-center justify-center gap-2 cursor-pointer ${
                  paymentMethod === "khqr"
                    ? "bg-[#E1251B] hover:bg-[#c91e15] text-white"
                    : "btn-primary"
                }`}
              >
                {placingOrder ? (
                  <>
                    <RefreshCw className="h-4 w-4 animate-spin" />
                    {t("cart.placingOrder")}
                  </>
                ) : !isAuthenticated ? (
                  <>
                    <Lock className="h-4 w-4" />
                    {t("cart.signInToPlace")}
                  </>
                ) : paymentMethod === "khqr" ? (
                  <>
                    <QrCode className="h-4 w-4" />
                    {t("cart.payWithAba", { amount: subtotal.toFixed(2) })}
                  </>
                ) : paymentMethod === "card" ? (
                  <>
                    <CreditCard className="h-4 w-4" />
                    {t("cart.payWithCard", { amount: subtotal.toFixed(2) })}
                  </>
                ) : (
                  <>
                    <CheckCircle2 className="h-4 w-4" />
                    {t("cart.placeOrderCod", { amount: subtotal.toFixed(2) })}
                  </>
                )}
              </button>

              <div className="space-y-1 text-center pt-1">
                <p className="flex items-center justify-center gap-1.5 text-[11px] text-(--text-muted)">
                  <ShieldCheck className="h-3.5 w-3.5 text-(--success)" />
                  {t("cart.safeCheckout")}
                </p>
              </div>
            </div>
          </div>
        </aside>
      </div>

      {/* Bakong KHQR Modal */}
      <BakongQRModal
        isOpen={isQRModalOpen}
        onClose={() => setIsQRModalOpen(false)}
        onPaid={(intent) => {
          setIsQRModalOpen(false);
          clearCart();
          toast.success(
            t("cartToasts.orderConfirmedTitle"),
            t("cartToasts.orderConfirmedDesc", { id: intent.order_id })
          );
          navigate(`/order-success/${intent.order_id}`);
        }}
        billingAddressId={qrAddressId}
        shippingAddressId={qrAddressId}
        totalAmount={subtotal}
      />
    </div>
  );
}