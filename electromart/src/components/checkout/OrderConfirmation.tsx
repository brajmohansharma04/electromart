"use client";

import React from "react";
import Link from "next/link";
import Image from "next/image";
import { 
  CheckCircle2, 
  Package, 
  MapPin, 
  Truck, 
  Calendar, 
  ArrowRight, 
  ShoppingBag,
  Printer,
  Sparkles
} from "lucide-react";
import { CartItem } from "@/types/cart.types";
import { CheckoutFormData } from "./CheckoutForm";
import { formatCurrency } from "@/utils/formatCurrency";

interface OrderConfirmationProps {
  orderNumber: string;
  formData: CheckoutFormData;
  items: CartItem[];
  totalAmount: number;
  paymentMethod?: string;
  paymentStatus?: string;
  transactionReference?: string;
}

export default function OrderConfirmation({
  orderNumber,
  formData,
  items,
  totalAmount,
  paymentMethod,
  paymentStatus,
  transactionReference,
}: OrderConfirmationProps) {
  const currentDate = React.useSyncExternalStore(
    () => () => {},
    () =>
      new Date().toLocaleDateString("en-IN", {
        day: "numeric",
        month: "short",
        year: "numeric",
      }),
    () => ""
  );

  const paymentLabels: Record<string, string> = {
    cod: "Cash on Delivery (Pay at Doorstep)",
    razorpay: "Razorpay Online Payment (Verified)",
  };

  const resolvedPaymentMethod =
    paymentMethod || paymentLabels[formData.paymentMethod] || "Cash on Delivery";
  const isPaid = paymentStatus === "Paid";

  const handlePrint = () => {
    if (typeof window !== "undefined") {
      window.print();
    }
  };

  return (
    <div className="max-w-3xl mx-auto space-y-8 animate-fadeIn">
      {/* Success Hero Banner */}
      <div className="rounded-3xl bg-coffee-brown text-warm-ivory p-8 sm:p-10 text-center relative overflow-hidden shadow-md">
        <div className="absolute -top-10 -right-10 h-40 w-40 rounded-full bg-olive-green/20 blur-2xl" />
        <div className="absolute -bottom-10 -left-10 h-40 w-40 rounded-full bg-sage-green/20 blur-2xl" />

        <div className="relative z-10 flex flex-col items-center">
          <div className="flex h-16 w-16 sm:h-20 sm:w-20 items-center justify-center rounded-3xl bg-olive-green text-pure-white shadow-lg mb-5 animate-bounce">
            <CheckCircle2 className="h-10 w-10 sm:h-12 sm:w-12" />
          </div>

          <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-olive-green/30 text-sage-green text-xs font-bold uppercase tracking-wider mb-2">
            <Sparkles className="h-3.5 w-3.5" />
            <span>{isPaid ? "Payment Verified & Order Confirmed" : "Order Confirmed"}</span>
          </div>

          <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-warm-ivory">
            Thank you, {formData.fullName}!
          </h1>
          <p className="mt-2 text-xs sm:text-sm text-warm-ivory/80 max-w-md mx-auto">
            {isPaid
              ? "Your Razorpay payment has been verified on the server and your order is confirmed for dispatch."
              : "Your Cash on Delivery order has been placed and scheduled for packing."}
          </p>

          <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
            <div className="px-4 py-2 rounded-2xl bg-coffee-dark border border-coffee-light text-xs font-medium text-warm-ivory/90">
              Order ID: <span className="font-mono font-bold text-sage-green">{orderNumber}</span>
            </div>
            <div className="px-4 py-2 rounded-2xl bg-coffee-dark border border-coffee-light text-xs font-medium text-warm-ivory/90 flex items-center gap-1.5">
              <Calendar className="h-3.5 w-3.5 text-sage-green" />
              <span>{currentDate}</span>
            </div>
          </div>
        </div>
      </div>

      {/* Order Info Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
        {/* Shipping Destination */}
        <div className="rounded-3xl bg-white border border-natural-beige p-6 shadow-xs">
          <div className="flex items-center gap-2.5 pb-3 border-b border-natural-beige text-coffee-brown">
            <MapPin className="h-4 w-4 text-olive-green" />
            <h3 className="font-bold text-xs uppercase tracking-wider">
              Shipping Destination
            </h3>
          </div>
          <div className="mt-3.5 text-xs text-coffee-brown/80 space-y-1">
            <p className="font-bold text-coffee-brown text-sm">{formData.fullName}</p>
            <p>{formData.street}</p>
            <p>
              {formData.city}, {formData.state} – {formData.pinCode}
            </p>
            <p className="pt-1 text-coffee-brown/60">Phone: {formData.phone}</p>
            <p className="text-coffee-brown/60">Email: {formData.email}</p>
          </div>
        </div>

        {/* Shipping & Payment Method */}
        <div className="rounded-3xl bg-white border border-natural-beige p-6 shadow-xs">
          <div className="flex items-center gap-2.5 pb-3 border-b border-natural-beige text-coffee-brown">
            <Truck className="h-4 w-4 text-olive-green" />
            <h3 className="font-bold text-xs uppercase tracking-wider">
              Logistics & Payment
            </h3>
          </div>
          <div className="mt-3.5 text-xs text-coffee-brown/80 space-y-2">
            <div>
              <span className="text-coffee-brown/60 block text-[11px]">Delivery Partner</span>
              <span className="font-semibold text-coffee-brown">
                BlueDart Express (Air Cargo)
              </span>
            </div>
            <div>
              <span className="text-coffee-brown/60 block text-[11px]">Estimated Arrival</span>
              <span className="font-semibold text-olive-green">
                Within 3–4 business days
              </span>
            </div>
            <div>
              <span className="text-coffee-brown/60 block text-[11px]">Payment Method & Status</span>
              <span className="font-semibold text-coffee-brown">
                {resolvedPaymentMethod} ({paymentStatus || "Pending"})
              </span>
              {transactionReference && (
                <span className="block font-mono text-[11px] text-olive-green mt-0.5">
                  Ref: {transactionReference}
                </span>
              )}
            </div>
          </div>
        </div>
      </div>

      {/* Items Breakdown */}
      <div className="rounded-3xl bg-white border border-natural-beige p-6 sm:p-7 shadow-xs">
        <div className="flex items-center justify-between pb-4 border-b border-natural-beige">
          <div className="flex items-center gap-2">
            <Package className="h-5 w-5 text-olive-green" />
            <h3 className="text-base font-bold text-coffee-brown">
              Items Ordered ({items.reduce((acc, i) => acc + i.quantity, 0)})
            </h3>
          </div>
          <button
            type="button"
            onClick={handlePrint}
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-coffee-brown/70 hover:text-coffee-brown px-3 py-1.5 rounded-xl border border-natural-beige bg-warm-ivory/50 transition-colors cursor-pointer"
          >
            <Printer className="h-3.5 w-3.5" />
            <span>Print Receipt</span>
          </button>
        </div>

        <div className="divide-y divide-natural-beige/40">
          {items.map(({ product, quantity }) => (
            <div key={product.id} className="py-3.5 flex items-center justify-between gap-4">
              <div className="flex items-center gap-3 min-w-0">
                <div className="relative h-12 w-12 shrink-0 overflow-hidden rounded-xl bg-warm-ivory/60 border border-natural-beige/60">
                  <Image
                    src={product.images[0]}
                    alt={product.name}
                    fill
                    sizes="48px"
                    className="object-cover"
                  />
                </div>
                <div className="min-w-0">
                  <h4 className="text-xs sm:text-sm font-semibold text-coffee-brown truncate">
                    {product.name}
                  </h4>
                  <p className="text-[11px] text-coffee-brown/60">
                    Qty: {quantity} • <span className="capitalize">{product.condition}</span>
                  </p>
                </div>
              </div>
              <span className="text-xs sm:text-sm font-bold text-coffee-brown shrink-0">
                {formatCurrency(product.price * quantity)}
              </span>
            </div>
          ))}
        </div>

        <div className="pt-4 mt-2 border-t border-natural-beige flex justify-between items-baseline">
          <span className="text-sm font-bold text-coffee-brown">Total Paid / Payable</span>
          <span className="text-xl font-extrabold text-coffee-brown">
            {formatCurrency(totalAmount)}
          </span>
        </div>
      </div>

      {/* Action Navigation */}
      <div className="flex flex-col sm:flex-row items-center justify-center gap-3 pt-2">
        <Link
          href="/products"
          className="w-full sm:w-auto inline-flex items-center justify-center gap-2 rounded-2xl bg-olive-green hover:bg-olive-dark text-pure-white py-3.5 px-6 font-bold text-sm shadow-sm transition-all"
        >
          <ShoppingBag className="h-4 w-4" />
          <span>Continue Shopping</span>
        </Link>
        <Link
          href="/account/orders"
          className="w-full sm:w-auto inline-flex items-center justify-center gap-2 rounded-2xl bg-white border border-natural-beige text-coffee-brown hover:bg-warm-ivory py-3.5 px-6 font-bold text-sm shadow-xs transition-all"
        >
          <span>View in My Orders</span>
          <ArrowRight className="h-4 w-4" />
        </Link>
      </div>
    </div>
  );
}
