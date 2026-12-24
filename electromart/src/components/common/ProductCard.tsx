"use client";

import React, { useState } from "react";
import Image from "next/image";
import { 
  Heart, 
  Star, 
  ShoppingBag, 
  ShieldCheck, 
  Eye, 
  Check,
  ArrowLeftRight
} from "lucide-react";
import { Product } from "@/types/product.types";
import { formatCurrency } from "@/utils/formatCurrency";
import { useStore } from "@/providers/StoreProvider";
import { useToast } from "@/components/common/Toast";
import Badge from "./Badge";
import QuickViewModal from "@/components/products/QuickViewModal";

export interface ProductCardProps {
  product: Product;
  className?: string;
  onAddToCart?: (product: Product) => void;
  onToggleWishlist?: (product: Product) => void;
  isWishlisted?: boolean;
  viewMode?: "grid" | "list";
}

/**
 * Premium ProductCard Component (Phase 11.2)
 * Features:
 * - Clicking the product card or its image opens the exact product Quick View modal popup
 * - Prevents opening popup when customer clicks Add to Cart or Wishlist button
 * - Smooth upward hover elevation with subtle glow and shadow
 * - Product image smooth zoom on hover
 * - Desktop hover Quick View pill and mobile-accessible Quick View button
 * - Animated Add to Cart button with checkmark, debounce, and toast feedback
 * - Respects stock availability
 */
export default function ProductCard({
  product,
  className = "",
  onAddToCart,
  onToggleWishlist,
  viewMode = "grid",
}: ProductCardProps) {
  const [addedAnimation, setAddedAnimation] = useState(false);
  const [isAdding, setIsAdding] = useState(false);
  const [isQuickViewOpen, setIsQuickViewOpen] = useState(false);

  const { addToCart, toggleWishlist, isInWishlist, toggleCompare, isInCompare, isHydrated } = useStore();
  const { showToast } = useToast();

  const isWished = isHydrated ? isInWishlist(product.id) : false;
  const isCompared = isHydrated ? isInCompare(product.id) : false;
  const inStock = product.stock > 0;

  const handleCompareClick = (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    toggleCompare(product);
  };

  const discountPercent =
    product.originalPrice > product.price
      ? Math.round(((product.originalPrice - product.price) / product.originalPrice) * 100)
      : product.discount || 0;

  // Toggle wishlist - stops propagation so popup is not triggered
  const handleWishlistClick = (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    toggleWishlist(product);

    if (onToggleWishlist) {
      onToggleWishlist(product);
    }
  };

  // Open Quick View Modal explicitly
  const handleQuickViewClick = (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setIsQuickViewOpen(true);
  };

  // Main Card Click: opens Quick View popup for this exact product
  // unless user clicked an interactive action (like wishlist or add to cart)
  const handleCardClick = (e: React.MouseEvent) => {
    const target = e.target as HTMLElement;
    if (target.closest("button") || target.closest("a")) {
      return;
    }
    e.preventDefault();
    setIsQuickViewOpen(true);
  };

  // Add to cart - stops propagation so popup is not triggered
  const handleAddToCartClick = (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();

    if (!inStock || isAdding) return;

    setIsAdding(true);
    const added = addToCart(product, 1);

    if (added) {
      setAddedAnimation(true);
      showToast(
        "Added to Cart",
        `${product.name} has been added to your shopping cart.`,
        "success"
      );

      if (onAddToCart) {
        onAddToCart(product);
      }

      setTimeout(() => {
        setAddedAnimation(false);
        setIsAdding(false);
      }, 900);
    } else {
      setIsAdding(false);
    }
  };

  const hasValidImage =
    product.images &&
    product.images.length > 0 &&
    (product.images[0].startsWith("/") || product.images[0].startsWith("http"));

  return (
    <>
      {viewMode === "list" ? (
        /* ================= LUXURY LIST VIEW CARD ================= */
        <div
          onClick={handleCardClick}
          className={`group relative flex flex-col sm:flex-row items-center gap-5 rounded-2xl bg-white border border-zinc-200/90 p-4 sm:p-5 transition-all duration-300 ease-out hover:-translate-y-1 hover:shadow-xl hover:shadow-sky-500/10 hover:border-sky-400/60 cursor-pointer ${className}`}
        >
          {/* Left: Product Image */}
          <div 
            onClick={handleQuickViewClick}
            className="relative flex aspect-square w-full sm:w-48 sm:h-48 shrink-0 items-center justify-center overflow-hidden rounded-xl bg-slate-50/80 border border-slate-100"
          >
            {hasValidImage ? (
              <Image
                src={product.images[0]}
                alt={product.name}
                fill
                sizes="(max-width: 768px) 100vw, 200px"
                className="object-cover p-3 transition-transform duration-500 ease-out group-hover:scale-108 will-change-transform"
              />
            ) : (
              <div className="flex flex-col items-center justify-center text-zinc-400 p-4 text-center">
                <ShoppingBag className="h-12 w-12 mb-1 stroke-[1.25]" />
                <span className="text-[10px] font-medium text-zinc-500">{product.brand}</span>
              </div>
            )}

            {/* Badges on Image */}
            <div className="absolute top-2 left-2 flex flex-col gap-1 z-10">
              {product.productType === "new" ? (
                <span className="rounded-md bg-sky-500 px-2 py-0.5 text-[9px] font-extrabold uppercase tracking-wider text-white shadow-xs">
                  NEW
                </span>
              ) : (
                <span className="rounded-md bg-zinc-900 border border-zinc-800 px-2 py-0.5 text-[9px] font-bold uppercase tracking-wider text-amber-300 shadow-xs">
                  VERIFIED PRE-OWNED
                </span>
              )}
              {discountPercent > 0 && (
                <span className="rounded-md bg-rose-500 px-2 py-0.5 text-[9px] font-extrabold text-white shadow-xs">
                  {discountPercent}% OFF
                </span>
              )}
            </div>
          </div>

          {/* Center: Details & Specs */}
          <div className="flex-1 flex flex-col justify-center min-w-0">
            <div className="flex items-center gap-2 text-xs text-zinc-500 mb-1">
              <span className="font-bold uppercase tracking-wider text-sky-600">{product.brand}</span>
              <span>•</span>
              <span className="capitalize">{product.category.replace(/-/g, " ")}</span>
            </div>

            <h3 className="font-extrabold text-base sm:text-lg text-slate-900 group-hover:text-sky-600 transition-colors line-clamp-1">
              {product.name}
            </h3>

            <p className="mt-1 text-xs text-zinc-600 line-clamp-2 max-w-xl">
              {product.description}
            </p>

            <div className="mt-3 flex items-center gap-3 text-xs text-zinc-600">
              <div className="flex items-center text-amber-500">
                <Star className="h-4 w-4 fill-current" />
                <span className="ml-1 font-bold text-slate-900">
                  {product.rating ? product.rating.toFixed(1) : "5.0"}
                </span>
              </div>
              <span>•</span>
              <span>{product.reviewCount || 0} verified reviews</span>
              <span>•</span>
              <span className={`inline-flex items-center gap-1 font-bold ${inStock ? "text-emerald-600" : "text-rose-500"}`}>
                <span className={`h-2 w-2 rounded-full ${inStock ? "bg-emerald-500 animate-pulse" : "bg-rose-500"}`} />
                {inStock ? `In Stock (${product.stock} available)` : "Out of Stock"}
              </span>
            </div>
          </div>

          {/* Right: Pricing & CTA */}
          <div 
            className="flex sm:flex-col items-center sm:items-end justify-between sm:justify-center gap-3 w-full sm:w-44 pt-3 sm:pt-0 sm:pl-4 border-t sm:border-t-0 sm:border-l border-zinc-200"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex flex-col sm:items-end">
              <span className="text-xl font-extrabold text-slate-900 tracking-tight">
                {formatCurrency(product.price)}
              </span>
              {product.originalPrice > product.price && (
                <span className="text-xs text-zinc-400 line-through">
                  {formatCurrency(product.originalPrice)}
                </span>
              )}
            </div>

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={handleCompareClick}
                aria-label={isCompared ? "Remove from comparison" : "Add to comparison"}
                title={isCompared ? "In Comparison (Click to remove)" : "Compare Product"}
                className={`flex h-10 w-10 items-center justify-center rounded-xl transition-all cursor-pointer ${
                  isCompared
                    ? "bg-blue-600 text-white shadow-xs ring-2 ring-blue-300"
                    : "bg-zinc-100 text-zinc-600 hover:bg-blue-50 hover:text-blue-600"
                }`}
              >
                <ArrowLeftRight className="h-4 w-4" />
              </button>

              <button
                type="button"
                onClick={handleWishlistClick}
                aria-label={isWished ? "Remove from wishlist" : "Add to wishlist"}
                className={`flex h-10 w-10 items-center justify-center rounded-xl transition-all cursor-pointer ${
                  isWished
                    ? "bg-rose-500 text-white shadow-xs"
                    : "bg-zinc-100 text-zinc-600 hover:bg-zinc-200 hover:text-rose-500"
                }`}
              >
                <Heart className={`h-4 w-4 ${isWished ? "fill-current" : ""}`} />
              </button>

              <button
                type="button"
                onClick={handleQuickViewClick}
                aria-label="Quick View"
                title="Quick View"
                className="flex h-10 w-10 items-center justify-center rounded-xl bg-zinc-100 text-zinc-600 hover:bg-sky-50 hover:text-sky-600 transition-colors cursor-pointer"
              >
                <Eye className="h-4 w-4" />
              </button>
            </div>

            {/* Gold / Yellow Primary CTA Button */}
            <button
              type="button"
              onClick={handleAddToCartClick}
              disabled={!inStock || isAdding}
              aria-label={`Add ${product.name} to cart`}
              className={`w-full flex h-10 items-center justify-center gap-2 rounded-xl px-4 text-xs font-extrabold transition-all cursor-pointer ${
                addedAnimation
                  ? "scale-95 bg-emerald-600 text-white shadow-xs"
                  : inStock
                  ? "bg-blue-600 hover:bg-blue-500 text-white active:scale-95 shadow-md shadow-blue-600/25"
                  : "bg-slate-100 text-slate-400 cursor-not-allowed"
              }`}
            >
              {addedAnimation ? (
                <>
                  <Check className="h-4 w-4 text-white" />
                  <span>Added to Cart!</span>
                </>
              ) : (
                <>
                  <ShoppingBag className="h-4 w-4 stroke-[2.2]" />
                  <span>{inStock ? "Add to Cart" : "Sold Out"}</span>
                </>
              )}
            </button>
          </div>
        </div>
      ) : (
        /* ================= LUXURY GRID VIEW CARD ================= */
        <div
          onClick={handleCardClick}
          className={`group relative flex flex-col justify-between h-full rounded-2xl bg-white border border-zinc-200/90 p-4 transition-all duration-300 ease-out hover:-translate-y-1.5 hover:shadow-xl hover:shadow-sky-500/10 hover:border-sky-400/60 cursor-pointer ${className}`}
        >
          <div>
            {/* Top Badges & Action Buttons */}
            <div className="flex items-center justify-between gap-2 z-10 mb-2">
              <div className="flex flex-wrap items-center gap-1.5">
                {product.productType === "new" ? (
                  <span className="rounded-md bg-sky-500 px-2 py-0.5 text-[9px] font-extrabold uppercase tracking-wider text-white shadow-xs">
                    NEW
                  </span>
                ) : (
                  <span className="rounded-md bg-zinc-900 border border-zinc-800 px-2 py-0.5 text-[9px] font-bold uppercase tracking-wider text-amber-300 shadow-xs">
                    USED • {product.condition || "VERIFIED"}
                  </span>
                )}

                {discountPercent > 0 && (
                  <span className="rounded-md bg-rose-500 px-2 py-0.5 text-[9px] font-extrabold text-white shadow-xs">
                    {discountPercent}% OFF
                  </span>
                )}
              </div>

              {/* Quick Actions (Compare, Wishlist & Mobile Quick View) */}
              <div 
                className="flex items-center gap-1"
                onClick={(e) => e.stopPropagation()}
              >
                {/* Compare Button */}
                <button
                  type="button"
                  onClick={handleCompareClick}
                  aria-label={isCompared ? "Remove from comparison" : "Add to comparison"}
                  title={isCompared ? "In Comparison (Click to remove)" : "Compare Product"}
                  className={`flex h-8 w-8 items-center justify-center rounded-full transition-all cursor-pointer ${
                    isCompared
                      ? "bg-blue-600 text-white shadow-xs ring-2 ring-blue-300"
                      : "bg-slate-100 text-zinc-600 hover:bg-blue-50 hover:text-blue-600"
                  }`}
                >
                  <ArrowLeftRight className="h-3.5 w-3.5" />
                </button>

                {/* Mobile Quick View button */}
                <button
                  type="button"
                  onClick={handleQuickViewClick}
                  aria-label={`Quick View ${product.name}`}
                  title="Quick View"
                  className="flex h-8 w-8 sm:hidden items-center justify-center rounded-full bg-slate-100 text-zinc-700 hover:bg-sky-50 hover:text-sky-600 transition-colors cursor-pointer"
                >
                  <Eye className="h-3.5 w-3.5" />
                </button>

                {/* Wishlist Button */}
                <button
                  type="button"
                  onClick={handleWishlistClick}
                  aria-label={isWished ? "Remove from wishlist" : "Add to wishlist"}
                  className={`flex h-8 w-8 items-center justify-center rounded-full transition-all cursor-pointer ${
                    isWished
                      ? "bg-rose-500 text-white shadow-xs"
                      : "bg-slate-100 text-zinc-600 hover:bg-zinc-200 hover:text-rose-500"
                  }`}
                >
                  <Heart className={`h-4 w-4 ${isWished ? "fill-current" : ""}`} />
                </button>
              </div>
            </div>

            {/* Product Image Container: Clicking opens the exact product Quick View modal */}
            <div 
              onClick={handleQuickViewClick}
              className="relative flex aspect-square w-full items-center justify-center overflow-hidden rounded-xl bg-slate-50/80 border border-slate-100/80 my-2 cursor-pointer"
            >
              <div className="relative w-full h-full flex items-center justify-center overflow-hidden">
                {hasValidImage ? (
                  <Image
                    src={product.images[0]}
                    alt={product.name}
                    fill
                    sizes="(max-width: 768px) 100vw, (max-width: 1200px) 50vw, 25vw"
                    className="object-cover p-3 transition-transform duration-500 ease-out group-hover:scale-108 will-change-transform"
                  />
                ) : (
                  <div className="flex flex-col items-center justify-center text-zinc-400 p-4 text-center">
                    <ShoppingBag className="h-16 w-16 mb-2 stroke-[1.25]" />
                    <span className="text-[11px] font-medium text-zinc-500">
                      {product.brand}
                    </span>
                  </div>
                )}

                {product.productType === "used" && (
                  <div className="absolute bottom-2 left-2 flex items-center gap-1 rounded-md bg-zinc-900/90 border border-zinc-800 px-2 py-0.5 text-[10px] text-zinc-200 font-medium backdrop-blur-xs z-10">
                    <ShieldCheck className="h-3.5 w-3.5 text-emerald-400" />
                    <span>30-Pt Inspected</span>
                  </div>
                )}
              </div>

              {/* Desktop Quick View Overlay (Appears smoothly on desktop hover) */}
              <div className="absolute inset-0 z-10 hidden sm:flex items-center justify-center opacity-0 group-hover:opacity-100 transition-all duration-300 pointer-events-none bg-black/15 backdrop-blur-[2px]">
                <button
                  type="button"
                  onClick={handleQuickViewClick}
                  aria-label={`Quick View ${product.name}`}
                  className="pointer-events-auto inline-flex items-center gap-1.5 px-4 py-2 rounded-full bg-zinc-900 hover:bg-sky-500 text-white text-xs font-extrabold shadow-lg transform translate-y-2 group-hover:translate-y-0 transition-all duration-300 active:scale-95 cursor-pointer hover:shadow-sky-500/25"
                >
                  <Eye className="h-3.5 w-3.5" />
                  <span>Quick View</span>
                </button>
              </div>
            </div>

            {/* Brand & Category */}
            <div className="mt-2 flex items-center justify-between text-xs text-zinc-500">
              <span className="font-bold uppercase tracking-wider text-sky-600">{product.brand}</span>
              <span className="capitalize">{product.category.replace(/-/g, " ")}</span>
            </div>

            {/* Product Title */}
            <button
              type="button"
              onClick={handleQuickViewClick}
              className="mt-1 text-left font-extrabold text-slate-900 group-hover:text-sky-600 transition-colors line-clamp-2 text-sm leading-snug min-h-[2.5rem] cursor-pointer"
            >
              {product.name}
            </button>

            {/* Rating & Reviews */}
            <div className="mt-2 flex items-center gap-1.5 text-xs text-zinc-600">
              <div className="flex items-center text-amber-500">
                <Star className="h-3.5 w-3.5 fill-current" />
                <span className="ml-1 font-bold text-slate-900">
                  {product.rating ? product.rating.toFixed(1) : "5.0"}
                </span>
              </div>
              <span>•</span>
              <span>{product.reviewCount || 0} reviews</span>
            </div>
          </div>

          {/* Pricing & Yellow/Gold Primary CTA Add to Cart Footer */}
          <div 
            className="mt-4 pt-3 border-t border-zinc-100 flex items-center justify-between gap-2"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex flex-col">
              <div className="flex items-baseline gap-1.5">
                <span className="text-base font-extrabold text-slate-900">
                  {formatCurrency(product.price)}
                </span>
                {product.originalPrice > product.price && (
                  <span className="text-xs text-zinc-400 line-through">
                    {formatCurrency(product.originalPrice)}
                  </span>
                )}
              </div>
              <span
                className={`text-[10px] font-bold inline-flex items-center gap-1 ${
                  inStock ? "text-emerald-600" : "text-rose-500"
                }`}
              >
                <span className={`h-1.5 w-1.5 rounded-full ${inStock ? "bg-emerald-500" : "bg-rose-500"}`} />
                {inStock ? "In Stock" : "Out of Stock"}
              </span>
            </div>

            {/* Premium Blue Primary Add to Cart Button */}
            <button
              type="button"
              onClick={handleAddToCartClick}
              disabled={!inStock || isAdding}
              aria-label={`Add ${product.name} to cart`}
              className={`flex h-9.5 items-center justify-center gap-1.5 rounded-xl px-3.5 text-xs font-bold transition-all cursor-pointer ${
                addedAnimation
                  ? "scale-95 bg-emerald-600 text-white shadow-xs"
                  : inStock
                  ? "bg-blue-600 hover:bg-blue-500 text-white active:scale-95 shadow-md shadow-blue-600/25"
                  : "bg-slate-100 text-slate-400 cursor-not-allowed"
              }`}
            >
              {addedAnimation ? (
                <>
                  <Check className="h-3.5 w-3.5 text-white animate-in zoom-in-75 duration-150" />
                  <span>Added!</span>
                </>
              ) : (
                <>
                  <ShoppingBag className="h-3.5 w-3.5 stroke-[2.2]" />
                  <span>{inStock ? "Add" : "Sold Out"}</span>
                </>
              )}
            </button>
          </div>
        </div>
      )}

      {/* Quick View Modal Popup for the exact selected product */}
      {isQuickViewOpen && (
        <QuickViewModal
          product={product}
          isOpen={isQuickViewOpen}
          onClose={() => setIsQuickViewOpen(false)}
        />
      )}
    </>
  );
}
