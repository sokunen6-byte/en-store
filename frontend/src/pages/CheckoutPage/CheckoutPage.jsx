import React, { useEffect, useState } from "react";
import { useNavigate, Link } from "react-router-dom";
import {
  CheckCircle2,
  ChevronRight,
  CreditCard,
  Truck,
  ShieldCheck,
  MapPin,
  QrCode,
  ArrowRight,
  AlertCircle,
  ShoppingBag,
} from "lucide-react";
import api from "../../services/api";
import { useAuthStore } from "../../store/authStore";
import { useCartStore } from "../../store/cartStore";
import { toast } from "../../store/toastStore";
import BakongQRModal from "../../components/BakongQRModal/BakongQRModal";
import CreditCardForm from "../../components/CreditCardForm/CreditCardForm";
import styles from "./CheckoutPage.module.css";
const _pageRoot = styles.pageRoot;

export default function CheckoutPage() {
  const { isAuthenticated, user } = useAuthStore();
  const { cart, loading: cartLoading, fetchCart, clearCart } = useCartStore();
  const navigate = useNavigate();

  const [addresses, setAddresses] = useState([]);
  const [selectedAddressId, setSelectedAddressId] = useState("");
  const [showNewAddress, setShowNewAddress] = useState(false);
  const [paymentMethod, setPaymentMethod] = useState("khqr");
  const [isQRModalOpen, setIsQRModalOpen] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);

  // Credit Card Form State
  const [cardData, setCardData] = useState({
    name: user?.first_name ? `${user.first_name} ${user.last_name || ""}`.trim().toUpperCase() : "",
    number: "",
    expiry: "",
    cvv: "",
  });

  const handleCardChange = (field, val) => {
    setCardData((prev) => ({ ...prev, [field]: val }));
  };

  const [newAddress, setNewAddress] = useState({
    name: "",
    address1: "",
    address2: "",
    city: "",
    zip_code: "",
    country: "cam",
  });

  const checkoutUserName = user?.first_name
    ? `${user.first_name} ${user.last_name || ""}`.trim().toUpperCase()
    : "";
  const [syncedUserName, setSyncedUserName] = useState(checkoutUserName);
  if (checkoutUserName && checkoutUserName !== syncedUserName) {
    setSyncedUserName(checkoutUserName);
    setCardData((prev) => ({
      ...prev,
      name: prev.name || checkoutUserName,
    }));
  }

  useEffect(() => {
    if (!isAuthenticated) {
      navigate("/login?redirect=/checkout");
      return;
    }

    fetchCart();

    async function loadAddresses() {
      try {
        const res = await api.get("/addresses/");
        setAddresses(res.data);
        if (res.data.length > 0) {
          setSelectedAddressId(res.data[0].id);
        } else {
          setShowNewAddress(true);
        }
      } catch (err) {
        console.error("Failed to load addresses:", err);
      }
    }
    loadAddresses();
  }, [isAuthenticated, navigate, fetchCart]);

  const handleCreateAddress = async (e) => {
    e.preventDefault();
    try {
      const res = await api.post("/addresses/", newAddress);
      setAddresses([...addresses, res.data]);
      setSelectedAddressId(res.data.id);
      setShowNewAddress(false);
      toast.success("Address Saved", "Shipping destination has been added.");
    } catch {
      setError("Failed to save address. Please check your inputs.");
    }
  };

  const executeOrderCreation = async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await api.post("/orders/checkout/", {
        shipping_address_id: selectedAddressId,
        billing_address_id: selectedAddressId,
      });
      clearCart();
      toast.success(
        "Order Confirmed!",
        `Order #${res.data.id} has been placed successfully.`
      );
      navigate(`/order-success/${res.data.id}`);
    } catch (err) {
      setError(
        err.response?.data?.error ||
          "Failed to place order. Ensure your cart is not empty."
      );
      toast.error("Order Failed", "Could not complete order. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  const handleCheckoutSubmit = () => {
    if (!selectedAddressId) {
      setError("Please select or add a shipping address.");
      toast.error("Address Required", "Please choose or add a shipping address.");
      return;
    }

    if (paymentMethod === "khqr") {
      setIsQRModalOpen(true);
      return;
    }

    if (paymentMethod === "card") {
      if (!cardData.name || !cardData.number || !cardData.expiry || !cardData.cvv) {
        setError("Please complete all credit card information.");
        toast.error("Card Details Missing", "Please complete card number, expiry, and CVV.");
        return;
      }
    }

    executeOrderCreation();
  };

  if (cartLoading && !cart) {
    return (
      <div className="container-page py-16">
        <div className="mb-8 h-10 w-56 animate-pulse rounded-xl bg-(--bg-surface-elevated)" />
        <div className="grid gap-8 lg:grid-cols-3">
          <div className="space-y-4 lg:col-span-2">
            <div className="skeleton h-48 rounded-[1.4rem]" />
            <div className="skeleton h-48 rounded-[1.4rem]" />
          </div>
          <div className="skeleton h-80 rounded-[1.4rem]" />
        </div>
      </div>
    );
  }

  if (!cart || cart.lines?.length === 0) {
    return (
      <div className="container-page flex flex-col items-center justify-center py-24 text-center">
        <span className="flex h-20 w-20 items-center justify-center rounded-full border border-(--border-subtle) bg-(--bg-surface) text-(--text-muted) shadow-(--shadow-card)">
          <ShoppingBag className="h-9 w-9 stroke-1" />
        </span>
        <h1 className="mt-6 text-3xl font-semibold text-(--text-primary)">
          Nothing to check out
        </h1>
        <p className="mt-2 max-w-sm text-sm text-(--text-muted)">
          Add a few pieces to your basket first, then we&apos;ll get everything
          ready for you.
        </p>
        <Link to="/products" className="btn btn-primary mt-6">
          Return to shopping
          <ArrowRight className="h-4 w-4" />
        </Link>
      </div>
    );
  }

  const totalAmount = parseFloat(cart.total_price || 0);

  return (
    <div className="container-page py-10 space-y-8 transition-colors duration-200">
      {/* Bakong KHQR Modal */}
      <BakongQRModal
        isOpen={isQRModalOpen}
        onClose={() => setIsQRModalOpen(false)}
        onPaid={(intent) => {
          setIsQRModalOpen(false);
          clearCart();
          toast.success(
            "Order Confirmed!",
            `Order #${intent.order_id} has been placed successfully.`
          );
          navigate(`/order-success/${intent.order_id}`);
        }}
        billingAddressId={selectedAddressId}
        shippingAddressId={selectedAddressId}
        totalAmount={totalAmount}
      />

      {/* Breadcrumb */}
      <nav className="flex items-center gap-1.5 text-[11px] font-semibold text-(--text-muted)">
        <Link to="/" className="transition-colors hover:text-(--accent-highlight)">
          Home
        </Link>
        <ChevronRight className="h-3 w-3" />
        <Link
          to="/cart"
          className="transition-colors hover:text-(--accent-highlight)"
        >
          Cart
        </Link>
        <ChevronRight className="h-3 w-3" />
        <span className="text-(--text-secondary)">Checkout</span>
      </nav>

      <div className="flex flex-col justify-between gap-5 sm:flex-row sm:items-end">
        <div>
          <span className="eyebrow">Almost there</span>
          <h1 className="mt-2 text-4xl font-semibold tracking-[-0.03em] text-(--text-primary) sm:text-5xl">
            Secure checkout
          </h1>
          <p className="mt-3 text-sm text-(--text-muted)">
            Review your delivery details and choose how you&apos;d like to pay.
          </p>
        </div>

        {/* Progress */}
        <div className="flex items-center gap-1.5 self-start rounded-full border border-(--border-subtle) bg-(--bg-surface) px-3 py-2 text-[10px] font-extrabold uppercase tracking-[0.1em] sm:self-auto">
          <span className="flex items-center gap-1.5 text-(--success)">
            <CheckCircle2 className="h-3.5 w-3.5" />
            Cart
          </span>
          <ChevronRight className="h-3 w-3 text-(--text-muted)" />
          <span className="flex items-center gap-1.5 rounded-full bg-(--accent-soft) px-2.5 py-1 text-(--accent-highlight)">
            2 · Details
          </span>
          <ChevronRight className="h-3 w-3 text-(--text-muted)" />
          <span className="text-(--text-muted)">3 · Payment</span>
        </div>
      </div>

      {error && (
        <div className="flex items-center gap-2.5 rounded-2xl border border-red-500/25 bg-red-500/10 p-4 text-sm font-medium text-red-500">
          <AlertCircle className="h-5 w-5 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-10 items-start">
        {/* Left Column: Address & Payment */}
        <div className="lg:col-span-2 space-y-8">
          {/* 1. Shipping Address Section */}
          <div className="bg-(--bg-surface) rounded-[1.5rem] border border-(--border-subtle) p-6 shadow-(--shadow-card) space-y-6">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <MapPin className="w-5 h-5 text-(--accent-highlight)" />
                <h2 className="text-lg font-bold text-(--text-primary)">
                  Shipping Address
                </h2>
              </div>
              {addresses.length > 0 && (
                <button
                  type="button"
                  onClick={() => setShowNewAddress(!showNewAddress)}
                  className="text-xs font-bold text-(--accent-highlight) hover:underline cursor-pointer"
                >
                  {showNewAddress ? "Select Existing" : "+ Add New Address"}
                </button>
              )}
            </div>

            {!showNewAddress && addresses.length > 0 ? (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                {addresses.map((addr) => (
                  <label
                    key={addr.id}
                    className={`p-4 rounded-2xl border-2 cursor-pointer transition-all flex flex-col justify-between ${
                      selectedAddressId === addr.id
                        ? "border-(--accent-highlight) bg-(--bg-surface-elevated)"
                        : "border-(--border-subtle) hover:border-(--border-strong)"
                    }`}
                  >
                    <div className="space-y-1">
                      <div className="flex items-center justify-between">
                        <span className="font-bold text-sm text-(--text-primary)">
                          {addr.name}
                        </span>
                        <input
                          type="radio"
                          name="selectedAddress"
                          checked={selectedAddressId === addr.id}
                          onChange={() => setSelectedAddressId(addr.id)}
                          className="accent-(--accent-highlight)"
                        />
                      </div>
                      <p className="text-xs text-(--text-secondary) leading-relaxed">
                        {addr.address1}
                        {addr.address2 && `, ${addr.address2}`}
                      </p>
                      <p className="text-xs text-(--text-muted)">
                        {addr.city}, {addr.zip_code} ({addr.country?.toUpperCase()})
                      </p>
                    </div>
                  </label>
                ))}
              </div>
            ) : (
              <form onSubmit={handleCreateAddress} className="space-y-4">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-bold text-(--text-primary) mb-1">
                      Contact Name
                    </label>
                    <input
                      required
                      type="text"
                      placeholder="Full Name"
                      value={newAddress.name}
                      onChange={(e) =>
                        setNewAddress({ ...newAddress, name: e.target.value })
                      }
                      className="w-full px-3.5 py-2.5 bg-(--bg-input) border border-(--border-subtle) rounded-xl text-sm text-(--text-primary) focus:outline-none focus:border-(--border-focus)"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-bold text-(--text-primary) mb-1">
                      City
                    </label>
                    <input
                      required
                      type="text"
                      placeholder="e.g. Phnom Penh"
                      value={newAddress.city}
                      onChange={(e) =>
                        setNewAddress({ ...newAddress, city: e.target.value })
                      }
                      className="w-full px-3.5 py-2.5 bg-(--bg-input) border border-(--border-subtle) rounded-xl text-sm text-(--text-primary) focus:outline-none focus:border-(--border-focus)"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-bold text-(--text-primary) mb-1">
                    Street Address
                  </label>
                  <input
                    required
                    type="text"
                    placeholder="House/Building, Street Number"
                    value={newAddress.address1}
                    onChange={(e) =>
                      setNewAddress({ ...newAddress, address1: e.target.value })
                    }
                    className="w-full px-3.5 py-2.5 bg-(--bg-input) border border-(--border-subtle) rounded-xl text-sm text-(--text-primary) focus:outline-none focus:border-(--border-focus)"
                  />
                </div>

                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-bold text-(--text-primary) mb-1">
                      Apartment / Suite (Optional)
                    </label>
                    <input
                      type="text"
                      placeholder="Apt 4B"
                      value={newAddress.address2}
                      onChange={(e) =>
                        setNewAddress({ ...newAddress, address2: e.target.value })
                      }
                      className="w-full px-3.5 py-2.5 bg-(--bg-input) border border-(--border-subtle) rounded-xl text-sm text-(--text-primary) focus:outline-none focus:border-(--border-focus)"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-bold text-(--text-primary) mb-1">
                      Postal Code
                    </label>
                    <input
                      type="text"
                      placeholder="12000"
                      value={newAddress.zip_code}
                      onChange={(e) =>
                        setNewAddress({ ...newAddress, zip_code: e.target.value })
                      }
                      className="w-full px-3.5 py-2.5 bg-(--bg-input) border border-(--border-subtle) rounded-xl text-sm text-(--text-primary) focus:outline-none focus:border-(--border-focus)"
                    />
                  </div>
                </div>

                <button
                  type="submit"
                  className="px-5 py-2.5 bg-(--accent-cta) hover:bg-(--accent-cta-hover) text-(--accent-cta-text) text-xs font-bold rounded-xl transition-colors cursor-pointer"
                >
                  Save Address
                </button>
              </form>
            )}
          </div>

          {/* 2. Payment Method Selector */}
          <div className="bg-(--bg-surface) rounded-[1.5rem] border border-(--border-subtle) p-6 shadow-(--shadow-card) space-y-6">
            <div className="flex items-center gap-2">
              <CreditCard className="w-5 h-5 text-(--accent-highlight)" />
              <h2 className="text-lg font-bold text-(--text-primary)">
                Payment Method
              </h2>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              {/* KHQR Option */}
              <label
                className={`p-4 rounded-2xl border-2 cursor-pointer transition-all flex flex-col justify-between ${
                  paymentMethod === "khqr"
                    ? "border-[#E1251B] bg-red-500/10"
                    : "border-(--border-subtle) hover:border-(--border-strong)"
                }`}
              >
                <div className="flex items-center justify-between mb-2">
                  <div className="w-7 h-7 rounded-lg bg-[#E1251B] text-white flex items-center justify-center font-black text-[10px]">
                    KH
                  </div>
                  <input
                    type="radio"
                    name="payment"
                    checked={paymentMethod === "khqr"}
                    onChange={() => setPaymentMethod("khqr")}
                    className="accent-[#E1251B]"
                  />
                </div>
                <div>
                  <p className="font-extrabold text-sm text-(--text-primary)">ABA&apos; QR · KHQR</p>
                  <p className="text-[11px] text-(--text-muted)">ABA Mobile &amp; Bakong</p>
                </div>
              </label>

              {/* Card Option */}
              <label
                className={`p-4 rounded-2xl border-2 cursor-pointer transition-all flex flex-col justify-between ${
                  paymentMethod === "card"
                    ? "border-(--accent-highlight) bg-(--bg-surface-elevated)"
                    : "border-(--border-subtle) hover:border-(--border-strong)"
                }`}
              >
                <div className="flex items-center justify-between mb-2">
                  <CreditCard className="w-6 h-6 text-(--accent-highlight)" />
                  <input
                    type="radio"
                    name="payment"
                    checked={paymentMethod === "card"}
                    onChange={() => setPaymentMethod("card")}
                    className="accent-(--accent-highlight)"
                  />
                </div>
                <div>
                  <p className="font-extrabold text-sm text-(--text-primary)">Credit Card</p>
                  <p className="text-[11px] text-(--text-muted)">Visa, Mastercard, JCB</p>
                </div>
              </label>

              {/* Cash On Delivery Option */}
              <label
                className={`p-4 rounded-2xl border-2 cursor-pointer transition-all flex flex-col justify-between ${
                  paymentMethod === "cod"
                    ? "border-emerald-600 bg-emerald-500/10"
                    : "border-(--border-subtle) hover:border-(--border-strong)"
                }`}
              >
                <div className="flex items-center justify-between mb-2">
                  <Truck className="w-6 h-6 text-emerald-600" />
                  <input
                    type="radio"
                    name="payment"
                    checked={paymentMethod === "cod"}
                    onChange={() => setPaymentMethod("cod")}
                    className="accent-emerald-600"
                  />
                </div>
                <div>
                  <p className="font-extrabold text-sm text-(--text-primary)">Cash on Delivery</p>
                  <p className="text-[11px] text-(--text-muted)">Pay when receiving</p>
                </div>
              </label>
            </div>

            {/* Sub-form based on selection */}
            {paymentMethod === "card" && (
              <CreditCardForm
                cardData={cardData}
                onChange={handleCardChange}
              />
            )}

            {paymentMethod === "khqr" && (
              <div className="bg-red-500/10 border border-red-500/20 rounded-2xl p-4 flex items-center gap-3">
                <div className="w-10 h-10 rounded-xl bg-white border border-red-200 flex items-center justify-center shrink-0 text-[#E1251B]">
                  <QrCode className="w-5 h-5" />
                </div>
                <div className="text-xs text-(--text-secondary)">
                  <span className="font-bold text-[#E1251B]">Instant QR Checkout:</span> When you click place order below, an interactive Bakong KHQR code will appear for instant scan &amp; confirmation.
                </div>
              </div>
            )}

            {paymentMethod === "cod" && (
              <div className="bg-emerald-500/10 border border-emerald-500/20 rounded-2xl p-4 flex items-center gap-3">
                <Truck className="w-5 h-5 text-emerald-600 shrink-0" />
                <p className="text-xs text-(--text-secondary) leading-relaxed">
                  Our courier will deliver to your shipping address and collect <strong className="text-(--text-primary)">${totalAmount.toFixed(2)}</strong> in cash upon arrival.
                </p>
              </div>
            )}
          </div>
        </div>

        {/* Right Column: Order Summary */}
        <div className="bg-(--bg-surface) rounded-[1.5rem] border border-(--border-subtle) p-6 shadow-(--shadow-card) space-y-6 sticky top-24">
          <h2 className="text-lg font-bold text-(--text-primary)">Order Summary</h2>

          <div className="space-y-3 max-h-60 overflow-y-auto pr-1">
            {cart.lines?.map((line) => (
              <div key={line.id} className="flex justify-between text-xs py-1">
                <span className="text-(--text-secondary) line-clamp-1 flex-1 pr-2">
                  {line.product?.name} &times; {line.quantity}
                </span>
                <span className="font-bold text-(--text-primary) shrink-0">
                  ${(parseFloat(line.product?.price || 0) * line.quantity).toFixed(2)}
                </span>
              </div>
            ))}
          </div>

          <div className="pt-4 border-t border-(--border-subtle) space-y-2 text-sm">
            <div className="flex justify-between text-(--text-muted)">
              <span>Subtotal</span>
              <span className="font-bold text-(--text-primary)">
                ${totalAmount.toFixed(2)}
              </span>
            </div>
            <div className="flex justify-between text-(--text-muted)">
              <span>Delivery Fee</span>
              <span className="text-emerald-500 font-bold">FREE</span>
            </div>
            <div className="pt-3 border-t border-(--border-subtle) flex justify-between text-base font-extrabold text-(--text-primary)">
              <span>Total Due</span>
              <span className="text-(--accent-highlight) font-bold">
                ${totalAmount.toFixed(2)}
              </span>
            </div>
          </div>

          <button
            onClick={handleCheckoutSubmit}
            disabled={loading}
            className={`w-full py-4 font-bold rounded-2xl active:scale-[0.99] shadow-lg flex items-center justify-center gap-2 transition-all cursor-pointer disabled:opacity-60 text-white ${
              paymentMethod === "khqr"
                ? "bg-[#E1251B] hover:bg-[#c91e15]"
                : "bg-(--accent-cta) hover:bg-(--accent-cta-hover) text-(--accent-cta-text)"
            }`}
          >
            {loading ? (
              "Processing Order..."
            ) : paymentMethod === "khqr" ? (
              <>
                <QrCode className="w-5 h-5" />
                Pay with Bakong KHQR
              </>
            ) : (
              <>
                Confirm &amp; Place Order
                <ArrowRight className="w-4 h-4" />
              </>
            )}
          </button>

          <div className="flex items-center justify-center gap-2 text-[11px] text-(--text-muted)">
            <ShieldCheck className="w-4 h-4 text-emerald-500" />
            <span>Guaranteed Safe &amp; Secure Checkout</span>
          </div>
        </div>
      </div>
    </div>
  );
}
