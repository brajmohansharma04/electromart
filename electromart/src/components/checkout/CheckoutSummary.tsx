"use client";

import React, { useState, useEffect } from "react";
import Image from "next/image";
import Link from "next/link";
import { 
  ShieldCheck, 
  Truck, 
  RotateCcw, 
  Tag, 
  Check, 
  X, 
  Sparkles, 
  Percent, 
  ChevronRight,
  Loader2
} from "lucide-react";
import { CartItem, CartSummary } from "@/types/cart.types";
import { formatCurrency } from "@/utils/formatCurrency";
import { API_BASE_URL } from "@/config/api";

export interface AppliedCouponInfo {
  code: string;
  discountAmount: number;
  discountType: "percentage" | "fixed";
  discountValue: number;
  message?: string;
}

interface CheckoutSummaryProps {
  items: CartItem[];
  summary: CartSummary;
  appliedCoupon?: AppliedCouponInfo | null;
  onApplyCoupon?: (coupon: AppliedCouponInfo) => void;
  onRemoveCoupon?: () => void;
}

interface AvailableCoupon {
  _id?: string;
  code: string;
  description?: string;
  discountType: "percentage" | "fixed";
  discountValue: number;
  minOrderValue?: number;
  maxDiscountLimit?: number;
}

export default function CheckoutSummary({
  items,
  summary,
  appliedCoupon,
  onApplyCoupon,
  onRemoveCoupon,
}: CheckoutSummaryProps) {
  const [couponCodeInput, setCouponCodeInput] = useState("");
  const [isValidating, setIsValidating] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [isCouponsModalOpen, setIsCouponsModalOpen] = useState(false);
  const [availableCoupons, setAvailableCoupons] = useState<AvailableCoupon[]>([]);
  const [isLoadingAvailable, setIsLoadingAvailable] = useState(false);

  // Fetch available active coupons when modal opens
  useEffect(() => {
    if (!isCouponsModalOpen || availableCoupons.length > 0) return;
    const timerId = setTimeout(() => {
      setIsLoadingAvailable(true);
      fetch(`${API_BASE_URL}/api/coupons/active`, { credentials: "include" })
        .then((res) => res.json())
        .then((data) => {
          if (data.success && data.coupons) {
            setAvailableCoupons(data.coupons);
          }
        })
        .catch((err) => console.error("Error fetching coupons:", err))
        .finally(() => setIsLoadingAvailable(false));
    }, 0);
    return () => clearTimeout(timerId);
  }, [isCouponsModalOpen, availableCoupons.length]);

  const handleApplyCoupon = async (codeToApply: string) => {
    if (!codeToApply.trim()) {
      setErrorMessage("Please enter a coupon code.");
      return;
    }

    setIsValidating(true);
    setErrorMessage(null);

    try {
      const res = await fetch(`${API_BASE_URL}/api/coupons/validate`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        credentials: "include",
        body: JSON.stringify({
          code: codeToApply.trim(),
          subtotal: summary.subtotal,
        }),
      });
      const data = await res.json();

      if (data.success && data.valid) {
        if (onApplyCoupon) {
          onApplyCoupon({
            code: data.code,
            discountAmount: data.discountAmount,
            discountType: data.discountType,
            discountValue: data.discountValue,
            message: data.message,
          });
        }
        setCouponCodeInput("");
        setIsCouponsModalOpen(false);
      } else {
        setErrorMessage(data.message || "Invalid or ineligible coupon code.");
      }
    } catch (err: unknown) {
      console.error("Coupon validate error:", err);
      setErrorMessage("Failed to validate coupon. Please try again.");
    } finally {
      setIsValidating(false);
    }
  };

  const couponDiscountAmount = appliedCoupon ? appliedCoupon.discountAmount : 0;
  const finalPayableTotal = Math.max(0, summary.total - couponDiscountAmount);

  return (
    <div className="rounded-3xl bg-white border border-slate-200/90 p-6 sm:p-7 shadow-sm flex flex-col gap-6 sticky top-28">
      <div className="flex items-center justify-between pb-3 border-b border-slate-100">
        <h2 className="text-base sm:text-lg font-bold text-slate-900">
          Order Summary
        </h2>
        <Link
          href="/cart"
          className="text-xs font-semibold text-blue-600 hover:underline"
        >
          Edit Cart ({summary.itemCount})
        </Link>
      </div>

      {/* Items list preview */}
      <div className="max-h-64 overflow-y-auto space-y-3 pr-1 divide-y divide-slate-100">
        {items.map(({ product, quantity }) => (
          <div key={product.id} className="flex gap-3 pt-3 first:pt-0">
            <div className="relative h-14 w-14 shrink-0 overflow-hidden rounded-xl bg-slate-50 border border-slate-200/60">
              {product.images?.[0] ? (
                <Image
                  src={product.images[0]}
                  alt={product.name}
                  fill
                  sizes="56px"
                  className="object-cover"
                />
              ) : (
                <div className="w-full h-full flex items-center justify-center text-[10px] text-slate-400">
                  IMG
                </div>
              )}
            </div>
            <div className="flex-1 min-w-0">
              <h4 className="text-xs font-bold text-slate-900 truncate">
                {product.name}
              </h4>
              <p className="text-[11px] text-slate-500 mt-0.5">
                Qty: {quantity} • <span className="capitalize">{product.condition}</span>
              </p>
              <p className="text-xs font-extrabold text-blue-600 mt-1">
                {formatCurrency(product.price * quantity)}
              </p>
            </div>
          </div>
        ))}
      </div>

      {/* Coupon & Discount Section */}
      <div className="pt-3 border-t border-slate-100">
        <div className="flex items-center justify-between mb-2">
          <label className="text-xs font-bold text-slate-800 flex items-center gap-1.5">
            <Tag className="h-3.5 w-3.5 text-blue-600" />
            <span>Have a Coupon Code?</span>
          </label>
          <button
            type="button"
            onClick={() => setIsCouponsModalOpen(true)}
            className="text-[11px] font-bold text-blue-600 hover:text-blue-700 hover:underline cursor-pointer flex items-center gap-0.5"
          >
            <span>View Coupons</span>
            <ChevronRight className="h-3 w-3" />
          </button>
        </div>

        {appliedCoupon ? (
          <div className="bg-emerald-50 border border-emerald-200 rounded-2xl p-3 flex items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <div className="h-8 w-8 rounded-xl bg-emerald-600 text-white flex items-center justify-center font-bold text-xs">
                <Check className="h-4 w-4" />
              </div>
              <div className="text-left">
                <p className="text-xs font-extrabold text-emerald-900 font-mono">
                  {appliedCoupon.code} APPLIED
                </p>
                <p className="text-[11px] text-emerald-700 font-medium">
                  Saved {formatCurrency(appliedCoupon.discountAmount)} on this order
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={onRemoveCoupon}
              className="text-xs font-bold text-rose-600 hover:text-rose-700 hover:bg-rose-50 px-2 py-1 rounded-lg transition-colors cursor-pointer"
            >
              Remove
            </button>
          </div>
        ) : (
          <form
            onSubmit={(e) => {
              e.preventDefault();
              handleApplyCoupon(couponCodeInput);
            }}
            className="flex gap-2"
          >
            <input
              type="text"
              value={couponCodeInput}
              onChange={(e) => {
                setCouponCodeInput(e.target.value.toUpperCase());
                setErrorMessage(null);
              }}
              placeholder="e.g. ELECTRO10"
              className="flex-1 bg-slate-50 border border-slate-200 rounded-xl px-3.5 py-2 text-xs font-mono font-bold text-slate-900 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-500 uppercase"
            />
            <button
              type="submit"
              disabled={isValidating || !couponCodeInput.trim()}
              className="px-4 py-2 rounded-xl bg-blue-600 hover:bg-blue-500 text-white font-bold text-xs shadow-sm active:scale-95 transition-all cursor-pointer disabled:opacity-50 flex items-center gap-1.5"
            >
              {isValidating ? (
                <Loader2 className="h-3.5 w-3.5 animate-spin" />
              ) : (
                <span>Apply</span>
              )}
            </button>
          </form>
        )}

        {errorMessage && (
          <p className="text-[11px] text-rose-600 font-medium mt-1.5">{errorMessage}</p>
        )}
      </div>

      {/* Financial Breakdown */}
      <div className="space-y-2 text-xs pt-2 border-t border-slate-100">
        <div className="flex justify-between text-slate-600">
          <span>Items Subtotal</span>
          <span className="font-semibold text-slate-900">
            {formatCurrency(summary.subtotal)}
          </span>
        </div>

        {summary.discount > 0 && (
          <div className="flex justify-between text-emerald-600 font-medium">
            <span>Catalog Discounts</span>
            <span>-{formatCurrency(summary.discount)}</span>
          </div>
        )}

        {appliedCoupon && (
          <div className="flex justify-between text-emerald-600 font-bold">
            <span className="flex items-center gap-1">
              <Sparkles className="h-3 w-3 text-emerald-500" />
              <span>Coupon Discount ({appliedCoupon.code})</span>
            </span>
            <span>-{formatCurrency(appliedCoupon.discountAmount)}</span>
          </div>
        )}

        <div className="flex justify-between text-slate-600">
          <span>Insured Doorstep Shipping</span>
          <span className="font-semibold text-slate-900">
            {summary.shipping === 0 ? (
              <span className="text-emerald-600 font-bold uppercase text-[11px]">FREE</span>
            ) : (
              formatCurrency(summary.shipping)
            )}
          </span>
        </div>
      </div>

      {/* Total Payable */}
      <div className="pt-3 border-t border-slate-200 flex items-baseline justify-between">
        <div>
          <span className="text-sm font-extrabold text-slate-900 block">
            Total Payable
          </span>
          <span className="text-[10px] text-slate-500">
            GST & all environmental fees included
          </span>
        </div>
        <div className="text-right">
          <span className="text-xl sm:text-2xl font-black text-blue-600">
            {formatCurrency(finalPayableTotal)}
          </span>
          {appliedCoupon && (
            <p className="text-[10px] text-emerald-600 font-bold">
              You save {formatCurrency(appliedCoupon.discountAmount)}!
            </p>
          )}
        </div>
      </div>

      {/* Assurances */}
      <div className="pt-4 border-t border-slate-100 space-y-2 text-[11px] text-slate-600">
        <div className="flex items-center gap-2">
          <Truck className="h-4 w-4 text-blue-600 shrink-0" />
          <span>Express 2–4 business days delivery</span>
        </div>
        <div className="flex items-center gap-2">
          <ShieldCheck className="h-4 w-4 text-blue-600 shrink-0" />
          <span>30-point verified hardware inspection guarantee</span>
        </div>
        <div className="flex items-center gap-2">
          <RotateCcw className="h-4 w-4 text-slate-500 shrink-0" />
          <span>7-day risk-free doorstep replacement</span>
        </div>
      </div>

      {/* Available Coupons Modal */}
      {isCouponsModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-xs animate-in fade-in duration-150">
          <div className="relative w-full max-w-md rounded-3xl bg-white border border-slate-200 p-6 shadow-2xl animate-in zoom-in-95 duration-150">
            <div className="flex items-center justify-between pb-3 border-b border-slate-100">
              <div className="flex items-center gap-2">
                <div className="p-2 rounded-xl bg-blue-100 text-blue-600">
                  <Percent className="h-4 w-4" />
                </div>
                <h3 className="font-extrabold text-slate-900 text-base">
                  Available Coupons
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setIsCouponsModalOpen(false)}
                className="p-1 rounded-full text-slate-400 hover:text-slate-700 hover:bg-slate-100 transition-colors cursor-pointer"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="mt-4 max-h-80 overflow-y-auto space-y-3 pr-1">
              {isLoadingAvailable ? (
                <div className="py-8 text-center text-slate-400 text-xs flex flex-col items-center gap-2">
                  <Loader2 className="h-5 w-5 animate-spin text-blue-600" />
                  <span>Loading valid coupons...</span>
                </div>
              ) : availableCoupons.length === 0 ? (
                <div className="py-8 text-center text-slate-500 text-xs">
                  No active coupons available at this time.
                </div>
              ) : (
                availableCoupons.map((coupon) => (
                  <div
                    key={coupon.code}
                    className="p-3.5 rounded-2xl border border-slate-200 hover:border-blue-400 transition-all bg-slate-50/60 flex flex-col gap-2"
                  >
                    <div className="flex items-center justify-between">
                      <span className="font-mono font-black text-sm px-2.5 py-1 rounded-lg bg-blue-600 text-white tracking-wider">
                        {coupon.code}
                      </span>
                      <button
                        type="button"
                        onClick={() => handleApplyCoupon(coupon.code)}
                        className="px-3 py-1 rounded-xl bg-white border border-blue-600 text-blue-600 hover:bg-blue-600 hover:text-white text-xs font-bold transition-all cursor-pointer shadow-xs"
                      >
                        Apply
                      </button>
                    </div>
                    <p className="text-xs text-slate-700 font-medium">
                      {coupon.description || `${coupon.discountValue}% OFF on your order`}
                    </p>
                    <div className="flex flex-wrap gap-2 text-[10px] text-slate-500">
                      <span>Min Order: ₹{(coupon.minOrderValue ?? 0).toLocaleString("en-IN")}</span>
                      {(coupon.maxDiscountLimit ?? 0) > 0 && (
                        <span>• Max Discount: ₹{(coupon.maxDiscountLimit ?? 0).toLocaleString("en-IN")}</span>
                      )}
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
