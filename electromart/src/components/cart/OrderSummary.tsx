"use client";

import React, { useState } from "react";
import Link from "next/link";
import { ArrowRight, ShieldCheck, Tag, Truck, CheckCircle2 } from "lucide-react";
import { CartSummary } from "@/types/cart.types";
import { formatCurrency } from "@/utils/formatCurrency";
import { useToast } from "@/components/common/Toast";

interface OrderSummaryProps {
  summary: CartSummary;
}

export default function OrderSummary({ summary }: OrderSummaryProps) {
  const [couponCode, setCouponCode] = useState("");
  const [appliedDiscount, setAppliedDiscount] = useState<number | null>(null);
  const [couponError, setCouponError] = useState("");
  const { showToast } = useToast();

  const handleApplyCoupon = (e: React.FormEvent) => {
    e.preventDefault();
    setCouponError("");

    const code = couponCode.trim().toUpperCase();
    if (code === "ELECTRO10") {
      const discountVal = Math.round(summary.subtotal * 0.1);
      setAppliedDiscount(discountVal);
      showToast("Coupon Applied!", "10% ElectroMart Insiders discount applied.", "success");
    } else {
      setCouponError("Invalid coupon code. Try ELECTRO10 for 10% off.");
      showToast("Invalid Coupon", "Use code ELECTRO10 for 10% off.", "warning");
    }
  };

  const finalTotal = Math.max(
    0,
    summary.total - (appliedDiscount || 0)
  );

  return (
    <div className="rounded-3xl bg-white border border-natural-beige p-6 sm:p-7 shadow-xs flex flex-col gap-6 sticky top-28">
      <h2 className="text-lg font-bold text-coffee-brown pb-3 border-b border-natural-beige">
        Order Summary
      </h2>

      {/* Breakdown lines */}
      <div className="space-y-3 text-xs sm:text-sm">
        <div className="flex items-center justify-between text-coffee-brown/80">
          <span>Items Subtotal ({summary.itemCount} items)</span>
          <span className="font-semibold text-coffee-brown">
            {formatCurrency(summary.subtotal)}
          </span>
        </div>

        {summary.discount > 0 && (
          <div className="flex items-center justify-between text-olive-green font-medium">
            <span>Product Discounts</span>
            <span>-{formatCurrency(summary.discount)}</span>
          </div>
        )}

        {appliedDiscount && (
          <div className="flex items-center justify-between text-olive-green font-medium">
            <span className="flex items-center gap-1">
              <Tag className="h-3.5 w-3.5" />
              <span>Coupon (ELECTRO10)</span>
            </span>
            <span>-{formatCurrency(appliedDiscount)}</span>
          </div>
        )}

        <div className="flex items-center justify-between text-coffee-brown/80">
          <span>Delivery Charges</span>
          <span className="font-semibold text-coffee-brown">
            {summary.shipping === 0 ? (
              <span className="text-olive-green font-bold uppercase text-xs">FREE</span>
            ) : (
              formatCurrency(summary.shipping)
            )}
          </span>
        </div>

        {summary.subtotal < 999 && summary.subtotal > 0 && (
          <p className="text-[11px] text-terracotta bg-terracotta/10 p-2 rounded-xl">
            Add {formatCurrency(999 - summary.subtotal)} more to qualify for <strong>Free Delivery</strong>!
          </p>
        )}
      </div>

      {/* Coupon Code Input */}
      <form onSubmit={handleApplyCoupon} className="pt-3 border-t border-natural-beige">
        <label htmlFor="coupon" className="block text-xs font-bold text-coffee-brown mb-2">
          Have a Promo Code?
        </label>
        <div className="flex gap-2">
          <input
            id="coupon"
            type="text"
            value={couponCode}
            onChange={(e) => {
              setCouponCode(e.target.value);
              if (couponError) setCouponError("");
            }}
            placeholder="Try ELECTRO10"
            className="flex-1 rounded-xl border border-natural-beige bg-warm-ivory/40 px-3.5 py-2 text-xs uppercase text-coffee-brown placeholder:text-coffee-brown/40 focus:border-olive-green focus:bg-white focus:outline-none"
          />
          <button
            type="submit"
            className="rounded-xl bg-coffee-brown px-4 py-2 text-xs font-bold text-warm-ivory hover:bg-coffee-dark transition-colors cursor-pointer"
          >
            Apply
          </button>
        </div>
        {couponError && (
          <p className="mt-1.5 text-xs text-terracotta">{couponError}</p>
        )}
        {appliedDiscount && (
          <div className="mt-1.5 flex items-center gap-1 text-xs text-olive-green font-medium">
            <CheckCircle2 className="h-3.5 w-3.5" />
            <span>10% Discount applied successfully</span>
          </div>
        )}
      </form>

      {/* Final Total */}
      <div className="pt-4 border-t border-natural-beige flex items-baseline justify-between">
        <div>
          <span className="text-base font-bold text-coffee-brown block">
            Total Amount
          </span>
          <span className="text-[11px] text-coffee-brown/60">
            Including all taxes & duties
          </span>
        </div>
        <span className="text-2xl font-extrabold text-coffee-brown">
          {formatCurrency(finalTotal)}
        </span>
      </div>

      {/* Checkout Button */}
      <div className="flex flex-col gap-3">
        <Link
          href="/checkout"
          className="w-full inline-flex items-center justify-center gap-2 rounded-2xl bg-olive-green hover:bg-olive-dark text-pure-white py-3.5 px-4 font-bold text-sm shadow-sm transition-all hover:shadow-md active:scale-98"
        >
          <span>Proceed to Checkout</span>
          <ArrowRight className="h-4 w-4" />
        </Link>

        <Link
          href="/products"
          className="text-center text-xs font-semibold text-coffee-brown/70 hover:text-olive-green transition-colors py-1"
        >
          ← Continue Shopping
        </Link>
      </div>

      {/* Security Assurance */}
      <div className="pt-3 border-t border-natural-beige/70 space-y-2 text-[11px] text-coffee-brown/70">
        <div className="flex items-center gap-2">
          <ShieldCheck className="h-4 w-4 text-olive-green shrink-0" />
          <span>30-Point Certified device guarantees</span>
        </div>
        <div className="flex items-center gap-2">
          <Truck className="h-4 w-4 text-sage-green shrink-0" />
          <span>Fast insured doorstep delivery</span>
        </div>
      </div>
    </div>
  );
}
