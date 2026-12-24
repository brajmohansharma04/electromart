"use client";

import React, { useState, useRef } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import Container from "@/components/common/Container";
import Breadcrumbs from "@/components/common/Breadcrumbs";
import CheckoutForm, { CheckoutFormData } from "@/components/checkout/CheckoutForm";
import CheckoutSummary, { AppliedCouponInfo } from "@/components/checkout/CheckoutSummary";
import OrderConfirmation from "@/components/checkout/OrderConfirmation";
import { useStore } from "@/providers/StoreProvider";
import { useAuth } from "@/providers/AuthProvider";
import { useToast } from "@/components/common/Toast";
import { CartItem } from "@/types/cart.types";
import { ArrowLeft, ShoppingBag, LogIn, AlertCircle, ShieldCheck, RefreshCw } from "lucide-react";
import {
  createOrder,
  createRazorpayOrder,
  verifyRazorpayPayment,
  reportRazorpayFailure,
  CreateOrderPayload,
} from "@/services/orderService";

interface RazorpayPaymentSuccessResponse {
  razorpay_payment_id: string;
  razorpay_order_id: string;
  razorpay_signature: string;
}

interface RazorpayPaymentFailedResponse {
  error?: {
    description?: string;
    reason?: string;
  };
}

interface RazorpayCheckoutOptions {
  key: string;
  amount: number;
  currency: string;
  name: string;
  description: string;
  order_id: string;
  prefill?: {
    name?: string;
    email?: string;
    contact?: string;
  };
  theme?: {
    color?: string;
  };
  modal?: {
    ondismiss?: () => void;
  };
  handler: (response: RazorpayPaymentSuccessResponse) => void;
}

interface RazorpayInstance {
  open: () => void;
  on: (event: "payment.failed", cb: (response: RazorpayPaymentFailedResponse) => void) => void;
}

declare global {
  interface Window {
    Razorpay?: new (options: RazorpayCheckoutOptions) => RazorpayInstance;
  }
}

function loadRazorpayCheckoutScript(): Promise<boolean> {
  if (typeof window === "undefined") return Promise.resolve(false);
  if (window.Razorpay) return Promise.resolve(true);

  return new Promise((resolve) => {
    const existing = document.querySelector<HTMLScriptElement>(
      'script[src="https://checkout.razorpay.com/v1/checkout.js"]'
    );
    if (existing) {
      existing.addEventListener("load", () => resolve(Boolean(window.Razorpay)));
      existing.addEventListener("error", () => resolve(false));
      return;
    }

    const script = document.createElement("script");
    script.src = "https://checkout.razorpay.com/v1/checkout.js";
    script.async = true;
    script.onload = () => resolve(Boolean(window.Razorpay));
    script.onerror = () => resolve(false);
    document.body.appendChild(script);
  });
}

export default function CheckoutPage() {
  return (
    <React.Suspense
      fallback={
        <div className="min-h-[60vh] flex items-center justify-center">
          <div className="h-8 w-8 rounded-full border-3 border-olive-green border-t-transparent animate-spin" />
        </div>
      }
    >
      <CheckoutContent />
    </React.Suspense>
  );
}

function CheckoutContent() {
  const router = useRouter();
  const { cart, cartSummary, clearCart, isHydrated } = useStore();
  const { user, isLoading: isAuthLoading } = useAuth();
  const { showToast } = useToast();

  const [confirmedOrder, setConfirmedOrder] = useState<{
    orderNumber: string;
    formData: CheckoutFormData;
    items: CartItem[];
    totalAmount: number;
    paymentMethod?: string;
    paymentStatus?: string;
    transactionReference?: string;
  } | null>(null);

  const [appliedCoupon, setAppliedCoupon] = useState<AppliedCouponInfo | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [submitStatusLabel, setSubmitStatusLabel] = useState<string>("");
  const [paymentError, setPaymentError] = useState<string | null>(null);
  const [pendingRetryOrderNumber, setPendingRetryOrderNumber] = useState<string | null>(null);
  const [lastFormData, setLastFormData] = useState<CheckoutFormData | null>(null);

  const idempotencyKeyRef = useRef<string>("");
  const getIdempotencyKey = () => {
    if (!idempotencyKeyRef.current) {
      idempotencyKeyRef.current =
        typeof crypto !== "undefined" && typeof crypto.randomUUID === "function"
          ? crypto.randomUUID()
          : `em_${Date.now()}_${Math.random().toString(36).slice(2, 10)}`;
    }
    return idempotencyKeyRef.current;
  };

  const effectiveItems: CartItem[] = cart;
  const effectiveSummary = cartSummary;

  const launchRazorpayCheckout = async (
    data: CheckoutFormData,
    retryOrderNumber?: string | null
  ) => {
    setSubmitStatusLabel("Loading Razorpay Checkout...");
    const scriptReady = await loadRazorpayCheckoutScript();
    if (!scriptReady || !window.Razorpay) {
      setIsSubmitting(false);
      setSubmitStatusLabel("");
      const msg = "Unable to load Razorpay Checkout script. Please check your internet connection or choose Cash on Delivery.";
      setPaymentError(msg);
      showToast("Checkout Error", msg, "error");
      return;
    }

    setSubmitStatusLabel("Creating secure payment order...");
    const rzpInit = await createRazorpayOrder(
      retryOrderNumber
        ? { existingOrderNumber: retryOrderNumber }
        : {
            items: effectiveItems.map((item) => ({
              productId: item.product.id || item.product.slug,
              slug: item.product.slug,
              name: item.product.name,
              quantity: item.quantity,
            })),
            shippingAddress: {
              fullName: data.fullName,
              street: data.street,
              city: data.city,
              state: data.state,
              pinCode: data.pinCode,
              phone: data.phone,
            },
            couponCode: appliedCoupon?.code,
            idempotencyKey: getIdempotencyKey(),
          }
    );

    if (!rzpInit.success || !rzpInit.keyId || !rzpInit.razorpayOrderId || !rzpInit.orderNumber || !rzpInit.amount) {
      setIsSubmitting(false);
      setSubmitStatusLabel("");
      if (rzpInit.message?.toLowerCase().includes("authentication") || rzpInit.message?.toLowerCase().includes("log in")) {
        showToast("Session Expired", "Please log in again to continue.", "warning");
        router.push("/login?redirect=/checkout");
        return;
      }
      const errMsg = rzpInit.message || "Failed to initialize Razorpay payment.";
      setPaymentError(errMsg);
      showToast("Payment Setup Failed", errMsg, "error");
      return;
    }

    const activeOrderNumber = rzpInit.orderNumber;
    let handledTerminalCallback = false;

    const rzp = new window.Razorpay({
      key: rzpInit.keyId,
      amount: rzpInit.amount,
      currency: rzpInit.currency || "INR",
      name: "ElectroMart",
      description: `Order #${activeOrderNumber}`,
      order_id: rzpInit.razorpayOrderId,
      prefill: {
        name: data.fullName,
        email: user?.email || data.email,
        contact: data.phone,
      },
      theme: {
        color: "#6B705C",
      },
      modal: {
        ondismiss: async () => {
          if (handledTerminalCallback) return;
          handledTerminalCallback = true;
          await reportRazorpayFailure({
            orderNumber: activeOrderNumber,
            reason: "Payment popup closed before completion.",
          });
          setPendingRetryOrderNumber(activeOrderNumber);
          setPaymentError("Payment was cancelled before completion. You can retry payment or switch to Cash on Delivery.");
          setIsSubmitting(false);
          setSubmitStatusLabel("");
          showToast("Payment Cancelled", "You can retry your payment anytime.", "warning");
        },
      },
      handler: async (response) => {
        if (handledTerminalCallback) return;
        handledTerminalCallback = true;
        setSubmitStatusLabel("Verifying payment signature...");

        const verifyRes = await verifyRazorpayPayment({
          orderNumber: activeOrderNumber,
          razorpay_order_id: response.razorpay_order_id,
          razorpay_payment_id: response.razorpay_payment_id,
          razorpay_signature: response.razorpay_signature,
        });

        setIsSubmitting(false);
        setSubmitStatusLabel("");

        if (verifyRes.success && verifyRes.order && verifyRes.order.paymentStatus === "Paid") {
          idempotencyKeyRef.current = "";
          setPendingRetryOrderNumber(null);
          setPaymentError(null);
          setConfirmedOrder({
            orderNumber: verifyRes.order.orderNumber,
            formData: data,
            items: effectiveItems,
            totalAmount: verifyRes.order.totalAmount,
            paymentMethod: verifyRes.order.paymentMethod,
            paymentStatus: verifyRes.order.paymentStatus,
            transactionReference:
              verifyRes.order.transactionReference || verifyRes.order.razorpayPaymentId,
          });

          if (cart.length > 0) {
            clearCart();
          }

          showToast(
            "Payment Verified!",
            `Order #${verifyRes.order.orderNumber} confirmed.`,
            "success"
          );

          if (typeof window !== "undefined") {
            window.scrollTo({ top: 0, behavior: "smooth" });
          }
        } else {
          setPendingRetryOrderNumber(activeOrderNumber);
          const errMsg = verifyRes.message || "Payment verification failed. Please retry.";
          setPaymentError(errMsg);
          showToast("Verification Failed", errMsg, "error");
        }
      },
    });

    rzp.on("payment.failed", async (failResp) => {
      if (handledTerminalCallback) return;
      handledTerminalCallback = true;
      const reason =
        failResp?.error?.description ||
        failResp?.error?.reason ||
        "Payment failed at Razorpay.";
      await reportRazorpayFailure({
        orderNumber: activeOrderNumber,
        reason,
      });
      setPendingRetryOrderNumber(activeOrderNumber);
      setPaymentError(`Payment failed: ${reason}. You can retry payment or use Cash on Delivery.`);
      setIsSubmitting(false);
      setSubmitStatusLabel("");
      showToast("Payment Failed", reason, "error");
    });

    setSubmitStatusLabel("Complete payment in Razorpay window...");
    rzp.open();
  };

  const handleCheckoutSubmit = async (data: CheckoutFormData) => {
    if (isSubmitting) return;

    if (effectiveItems.length === 0) {
      showToast("Cart Empty", "Please add at least one product before placing an order.", "warning");
      return;
    }

    if (!user) {
      showToast(
        "Sign In Required",
        "You must be signed in to place an order. Redirecting to login...",
        "warning"
      );
      router.push("/login?redirect=/checkout");
      return;
    }

    setLastFormData(data);
    setPaymentError(null);
    setIsSubmitting(true);

    try {
      if (data.paymentMethod === "razorpay") {
        await launchRazorpayCheckout(data, pendingRetryOrderNumber);
        return;
      }

      // Cash on Delivery (COD) flow
      setSubmitStatusLabel("Placing Cash on Delivery order...");
      const payload: CreateOrderPayload = {
        items: effectiveItems.map((item) => ({
          productId: item.product.id || item.product.slug,
          slug: item.product.slug,
          name: item.product.name,
          quantity: item.quantity,
          price: item.product.price,
          image: item.product.images?.[0] || "",
          condition: item.product.condition,
        })),
        shippingAddress: {
          fullName: data.fullName,
          street: data.street,
          city: data.city,
          state: data.state,
          pinCode: data.pinCode,
          phone: data.phone,
        },
        email: user.email,
        paymentMethod: "Cash on Delivery",
        notes: data.notes,
        couponCode: appliedCoupon?.code,
        idempotencyKey: getIdempotencyKey(),
      };

      const res = await createOrder(payload);

      if (res.success && res.order) {
        idempotencyKeyRef.current = "";
        setPendingRetryOrderNumber(null);
        setConfirmedOrder({
          orderNumber: res.order.orderNumber,
          formData: data,
          items: effectiveItems,
          totalAmount: res.order.totalAmount,
          paymentMethod: res.order.paymentMethod,
          paymentStatus: res.order.paymentStatus,
          transactionReference: res.order.transactionReference,
        });

        if (cart.length > 0) {
          clearCart();
        }

        showToast("Order Placed!", `Order #${res.order.orderNumber} confirmed.`, "success");

        if (typeof window !== "undefined") {
          window.scrollTo({ top: 0, behavior: "smooth" });
        }
      } else {
        if (res.message?.toLowerCase().includes("authentication") || res.message?.toLowerCase().includes("log in")) {
          showToast("Session Expired", "Please log in again to place your order.", "warning");
          router.push("/login?redirect=/checkout");
        } else {
          setPaymentError(res.message || "Failed to place COD order.");
          showToast("Order Notice", res.message || "Failed to process order. Please try again.", "error");
        }
      }
    } catch (err: unknown) {
      const errorMsg = err instanceof Error ? err.message : "An unexpected error occurred.";
      setPaymentError(errorMsg);
      showToast("Submission Error", errorMsg, "error");
    } finally {
      if (data.paymentMethod !== "razorpay") {
        setIsSubmitting(false);
        setSubmitStatusLabel("");
      }
    }
  };

  const handleRetryRazorpay = async () => {
    if (isSubmitting || !lastFormData || !pendingRetryOrderNumber) return;
    setPaymentError(null);
    setIsSubmitting(true);
    await launchRazorpayCheckout({ ...lastFormData, paymentMethod: "razorpay" }, pendingRetryOrderNumber);
  };

  return (
    <div className="py-6 sm:py-10">
      <Container>
        {/* Breadcrumbs */}
        <div className="mb-6">
          <Breadcrumbs
            items={[
              { label: "Home", href: "/" },
              { label: "Cart", href: "/cart" },
              { label: "Checkout" },
            ]}
          />
        </div>

        {confirmedOrder ? (
          <OrderConfirmation
            orderNumber={confirmedOrder.orderNumber}
            formData={confirmedOrder.formData}
            items={confirmedOrder.items}
            totalAmount={confirmedOrder.totalAmount}
            paymentMethod={confirmedOrder.paymentMethod}
            paymentStatus={confirmedOrder.paymentStatus}
            transactionReference={confirmedOrder.transactionReference}
          />
        ) : (
          <div>
            <div className="mb-8 flex flex-wrap items-center justify-between gap-4">
              <div>
                <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-coffee-brown">
                  Express Checkout
                </h1>
                <p className="mt-1 text-xs sm:text-sm text-coffee-brown/70">
                  Complete your shipping details below and pay via Razorpay or Cash on Delivery.
                </p>
              </div>

              <Link
                href="/cart"
                className="inline-flex items-center gap-1.5 text-xs font-semibold text-coffee-brown/70 hover:text-olive-green transition-colors"
              >
                <ArrowLeft className="h-4 w-4" />
                <span>Return to Cart</span>
              </Link>
            </div>

            {/* Authentication Notice if customer is not logged in */}
            {!isAuthLoading && !user && (
              <div className="mb-6 rounded-2xl bg-terracotta/10 border border-terracotta/30 p-4 text-xs text-coffee-brown flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div className="flex items-center gap-2.5">
                  <AlertCircle className="h-4 w-4 text-terracotta shrink-0" />
                  <span>
                    <strong>Sign In Required:</strong> You must be signed in to place an order. Your items are safe in your cart.
                  </span>
                </div>
                <Link
                  href="/login?redirect=/checkout"
                  className="inline-flex items-center gap-1.5 rounded-xl bg-olive-green px-4 py-2 text-xs font-bold text-pure-white hover:bg-olive-dark transition-colors shrink-0"
                >
                  <LogIn className="h-3.5 w-3.5" />
                  <span>Sign In to Checkout</span>
                </Link>
              </div>
            )}

            {/* Verified Customer Badge if logged in */}
            {!isAuthLoading && user && (
              <div className="mb-6 rounded-2xl bg-sage-green/15 border border-sage-green/30 p-3.5 text-xs text-coffee-brown flex items-center gap-2">
                <ShieldCheck className="h-4 w-4 text-olive-green shrink-0" />
                <span>
                  Checking out as <strong>{user.name}</strong> ({user.email}). Identity verified via secure session.
                </span>
              </div>
            )}

            {/* Payment Error & Retry Banner */}
            {paymentError && (
              <div className="mb-6 rounded-2xl bg-terracotta/10 border border-terracotta/40 p-4 text-xs text-coffee-brown flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div className="flex items-start gap-2.5">
                  <AlertCircle className="h-4 w-4 text-terracotta shrink-0 mt-0.5" />
                  <div>
                    <p className="font-bold text-terracotta">Payment Notice</p>
                    <p className="mt-0.5 text-coffee-brown/85">{paymentError}</p>
                  </div>
                </div>
                {pendingRetryOrderNumber && lastFormData && (
                  <button
                    type="button"
                    onClick={handleRetryRazorpay}
                    disabled={isSubmitting}
                    className="inline-flex items-center gap-1.5 rounded-xl bg-olive-green hover:bg-olive-dark text-pure-white px-4 py-2 text-xs font-bold transition-colors shrink-0 cursor-pointer disabled:opacity-50"
                  >
                    <RefreshCw className="h-3.5 w-3.5" />
                    <span>Retry Razorpay Payment</span>
                  </button>
                )}
              </div>
            )}

            {/* Empty Cart State: block checkout without items */}
            {isHydrated && cart.length === 0 ? (
              <div className="rounded-3xl bg-white border border-natural-beige p-8 sm:p-12 text-center shadow-xs max-w-xl mx-auto my-6">
                <div className="mx-auto mb-4 flex h-14 w-14 items-center justify-center rounded-2xl bg-warm-ivory text-olive-green border border-natural-beige">
                  <ShoppingBag className="h-7 w-7" />
                </div>
                <h2 className="text-xl font-extrabold text-coffee-brown">
                  Your cart is empty
                </h2>
                <p className="mt-2 text-xs sm:text-sm text-coffee-brown/70 leading-relaxed">
                  Add electronics to your cart before proceeding to Razorpay or Cash on Delivery checkout.
                </p>
                <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
                  <Link
                    href="/products"
                    className="inline-flex items-center gap-2 rounded-2xl bg-olive-green hover:bg-olive-dark text-pure-white px-6 py-3 font-bold text-xs shadow-xs transition-colors"
                  >
                    <ShoppingBag className="h-4 w-4" />
                    <span>Browse Products</span>
                  </Link>
                  <Link
                    href="/cart"
                    className="inline-flex items-center gap-1.5 rounded-2xl border border-natural-beige bg-warm-ivory/40 hover:bg-natural-beige text-coffee-brown px-5 py-3 font-bold text-xs transition-colors"
                  >
                    <ArrowLeft className="h-4 w-4" />
                    <span>View Cart</span>
                  </Link>
                </div>
              </div>
            ) : (
              /* Main Checkout Grid */
              <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
                {/* Left Form: 7 cols */}
                <div className="lg:col-span-7 xl:col-span-8">
                  <CheckoutForm
                    initialData={
                      user
                        ? {
                            fullName: user.name || "",
                            email: user.email || "",
                            phone: user.phone || "",
                          }
                        : undefined
                    }
                    onSubmit={handleCheckoutSubmit}
                    isSubmitting={isSubmitting}
                    submitLabel={submitStatusLabel}
                  />
                </div>

                {/* Right Summary: 5 cols */}
                <div className="lg:col-span-5 xl:col-span-4">
                  <CheckoutSummary
                    items={effectiveItems}
                    summary={effectiveSummary}
                    appliedCoupon={appliedCoupon}
                    onApplyCoupon={(c) => setAppliedCoupon(c)}
                    onRemoveCoupon={() => setAppliedCoupon(null)}
                  />
                </div>
              </div>
            )}
          </div>
        )}
      </Container>
    </div>
  );
}
