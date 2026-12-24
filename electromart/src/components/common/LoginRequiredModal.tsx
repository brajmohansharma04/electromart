"use client";

import React, { useEffect, useCallback } from "react";
import Image from "next/image";
import { Lock, X, ArrowRight, ShoppingBag, ShieldAlert } from "lucide-react";
import { Product } from "@/types/product.types";
import { formatCurrency } from "@/utils/formatCurrency";

interface LoginRequiredModalProps {
  isOpen: boolean;
  onClose: () => void;
  onConfirmLogin: () => void;
  product?: Product | null;
  quantity?: number;
}

export default function LoginRequiredModal({
  isOpen,
  onClose,
  onConfirmLogin,
  product,
  quantity = 1,
}: LoginRequiredModalProps) {
  // Handle ESC key to dismiss modal
  const handleKeyDown = useCallback(
    (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        onClose();
      }
    },
    [onClose]
  );

  useEffect(() => {
    if (isOpen) {
      document.addEventListener("keydown", handleKeyDown);
      // Prevent background scrolling while modal is open
      document.body.style.overflow = "hidden";
    } else {
      document.body.style.overflow = "";
    }

    return () => {
      document.removeEventListener("keydown", handleKeyDown);
      document.body.style.overflow = "";
    };
  }, [isOpen, handleKeyDown]);

  if (!isOpen) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-coffee-brown/60 backdrop-blur-xs animate-in fade-in duration-200"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-labelledby="login-required-title"
    >
      {/* Modal Card - stop click propagation so clicking inside does not dismiss */}
      <div
        className="relative w-full max-w-md rounded-3xl bg-white border border-natural-beige p-6 sm:p-8 shadow-2xl animate-in zoom-in-95 duration-150 text-coffee-brown"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Close (X) button */}
        <button
          type="button"
          onClick={onClose}
          aria-label="Close modal"
          className="absolute right-4 top-4 p-2 rounded-full text-coffee-brown/50 hover:text-coffee-brown hover:bg-natural-beige/50 transition-colors cursor-pointer"
        >
          <X className="h-4 w-4" />
        </button>

        {/* Header Icon & Title */}
        <div className="flex flex-col items-center text-center">
          <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-olive-green/10 text-olive-green mb-3.5">
            <Lock className="h-7 w-7" />
          </div>

          <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-natural-beige/60 text-[11px] font-bold text-coffee-brown uppercase tracking-wider mb-2">
            <ShieldAlert className="h-3.5 w-3.5 text-terracotta" />
            <span>Customer Authentication</span>
          </div>

          <h2
            id="login-required-title"
            className="text-xl sm:text-2xl font-extrabold text-coffee-brown tracking-tight"
          >
            Login Required
          </h2>

          <p className="mt-2 text-xs sm:text-sm text-coffee-brown/75 leading-relaxed max-w-sm">
            Please login to your account before adding products to your cart.
          </p>
        </div>

        {/* Product Preview (if available) */}
        {product && (
          <div className="mt-5 p-3.5 rounded-2xl bg-warm-ivory/60 border border-natural-beige flex items-center gap-3">
            <div className="relative h-14 w-14 shrink-0 rounded-xl bg-white border border-natural-beige overflow-hidden p-1 flex items-center justify-center">
              {product.images && product.images.length > 0 && (product.images[0].startsWith("/") || product.images[0].startsWith("http")) ? (
                <Image
                  src={product.images[0]}
                  alt={product.name}
                  fill
                  sizes="56px"
                  unoptimized
                  className="object-contain p-1"
                />
              ) : (
                <ShoppingBag className="h-6 w-6 text-olive-green/50" />
              )}
            </div>

            <div className="flex-1 min-w-0">
              <p className="text-xs font-bold text-coffee-brown truncate">{product.name}</p>
              <div className="flex items-center gap-2 mt-0.5 text-[11px] text-coffee-brown/70">
                <span className="font-semibold text-coffee-brown">{formatCurrency(product.price)}</span>
                <span>•</span>
                <span>Qty: {quantity}</span>
              </div>
            </div>
          </div>
        )}

        {/* Action Buttons */}
        <div className="mt-6 flex flex-col gap-2.5">
          {/* Sign In / Login Button */}
          <button
            type="button"
            onClick={onConfirmLogin}
            className="w-full inline-flex items-center justify-center gap-2 rounded-2xl bg-olive-green hover:bg-olive-dark text-pure-white py-3.5 px-4 text-xs sm:text-sm font-bold shadow-sm transition-all cursor-pointer active:scale-98"
          >
            <span>Sign In / Login</span>
            <ArrowRight className="h-4 w-4" />
          </button>

          {/* Cancel / Continue Shopping Button */}
          <button
            type="button"
            onClick={onClose}
            className="w-full inline-flex items-center justify-center rounded-2xl bg-warm-ivory hover:bg-natural-beige/60 text-coffee-brown py-3 px-4 text-xs sm:text-sm font-semibold transition-all cursor-pointer"
          >
            <span>Cancel / Continue Shopping</span>
          </button>
        </div>
      </div>
    </div>
  );
}
