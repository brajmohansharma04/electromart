"use client";

import React, { useState, useEffect, useCallback } from "react";
import Image from "next/image";
import Link from "next/link";
import { 
  X, 
  Star, 
  ShoppingBag, 
  Heart, 
  ShieldCheck, 
  Check, 
  ArrowRight, 
  Minus, 
  Plus, 
  CheckCircle2, 
  AlertCircle,
  Truck,
  RotateCcw
} from "lucide-react";
import { Product } from "@/types/product.types";
import { formatCurrency } from "@/utils/formatCurrency";
import { useStore } from "@/providers/StoreProvider";
import { useToast } from "@/components/common/Toast";
import Badge from "@/components/common/Badge";

export interface QuickViewModalProps {
  product: Product | null;
  isOpen: boolean;
  onClose: () => void;
}

export default function QuickViewModal({
  product,
  isOpen,
  onClose,
}: QuickViewModalProps) {
  const [selectedImageIndex, setSelectedImageIndex] = useState(0);
  const [quantity, setQuantity] = useState(1);
  const [isAdding, setIsAdding] = useState(false);
  const [addedSuccess, setAddedSuccess] = useState(false);

  const { addToCart, toggleWishlist, isInWishlist, isHydrated } = useStore();
  const { showToast } = useToast();

  // Reset state when a new product is opened
  useEffect(() => {
    if (!product) return;
    const timerId = setTimeout(() => {
      setSelectedImageIndex(0);
      setQuantity(1);
      setAddedSuccess(false);
    }, 0);
    return () => clearTimeout(timerId);
  }, [product]);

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
      document.body.style.overflow = "hidden";
    } else {
      document.body.style.overflow = "";
    }

    return () => {
      document.removeEventListener("keydown", handleKeyDown);
      document.body.style.overflow = "";
    };
  }, [isOpen, handleKeyDown]);

  if (!isOpen || !product) return null;

  const isWished = isHydrated ? isInWishlist(product.id) : false;
  const inStock = product.stock > 0;
  const maxStock = Math.max(1, product.stock);

  const discountPercent =
    product.originalPrice > product.price
      ? Math.round(((product.originalPrice - product.price) / product.originalPrice) * 100)
      : product.discount || 0;

  const handleQuantityChange = (delta: number) => {
    setQuantity((prev) => {
      const updated = prev + delta;
      if (updated < 1) return 1;
      if (updated > maxStock) return maxStock;
      return updated;
    });
  };

  const handleAddToCart = () => {
    if (!inStock || isAdding) return;

    setIsAdding(true);
    const added = addToCart(product, quantity);

    if (added) {
      setAddedSuccess(true);
      showToast(
        "Added to Cart",
        `${quantity}x ${product.name} added to your shopping cart.`,
        "success"
      );
      setTimeout(() => {
        setAddedSuccess(false);
        setIsAdding(false);
      }, 1200);
    } else {
      setIsAdding(false);
    }
  };

  const handleWishlistClick = (e: React.MouseEvent) => {
    e.preventDefault();
    toggleWishlist(product);
  };

  const images = product.images && product.images.length > 0 ? product.images : [];
  const currentImage = images[selectedImageIndex] || images[0];

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="quick-view-title"
      className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-6 bg-coffee-dark/75 backdrop-blur-md animate-in fade-in duration-300 motion-reduce:animate-none overflow-y-auto"
      onClick={onClose}
    >
      {/* Modal Dialog Card */}
      <div
        className="relative w-full max-w-4xl my-auto rounded-3xl bg-white border border-natural-beige shadow-2xl overflow-hidden animate-in zoom-in-95 fade-in duration-300 motion-reduce:animate-none max-h-[90vh] flex flex-col"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Close Button */}
        <button
          type="button"
          onClick={onClose}
          aria-label="Close Quick View"
          className="absolute right-4 top-4 z-20 flex h-9 w-9 items-center justify-center rounded-full bg-white/95 text-coffee-brown/70 hover:text-coffee-brown hover:bg-natural-beige/60 border border-natural-beige/70 shadow-sm transition-all active:scale-95 cursor-pointer"
        >
          <X className="h-4 w-4" />
        </button>

        <div className="grid grid-cols-1 md:grid-cols-2 overflow-y-auto">
          {/* Left Column: Image Gallery */}
          <div className="bg-warm-ivory/40 p-6 sm:p-8 flex flex-col justify-between border-b md:border-b-0 md:border-r border-natural-beige/60">
            {/* Top Badges overlay on image */}
            <div className="flex items-center justify-between mb-4 z-10">
              <div className="flex items-center gap-1.5 flex-wrap">
                {product.productType === "new" ? (
                  <Badge variant="new" size="sm">
                    New
                  </Badge>
                ) : (
                  <Badge variant="used" size="sm">
                    Used • {product.condition || "Inspected"}
                  </Badge>
                )}

                {discountPercent > 0 && (
                  <Badge variant="sale" size="sm">
                    {discountPercent}% OFF
                  </Badge>
                )}
              </div>

              {/* Wishlist Button in Modal */}
              <button
                type="button"
                onClick={handleWishlistClick}
                aria-label={isWished ? "Remove from wishlist" : "Add to wishlist"}
                className={`flex h-9 w-9 items-center justify-center rounded-full border shadow-xs transition-all cursor-pointer ${
                  isWished
                    ? "bg-terracotta border-terracotta text-pure-white"
                    : "bg-white border-natural-beige text-coffee-brown hover:bg-natural-beige/50"
                }`}
              >
                <Heart className={`h-4 w-4 ${isWished ? "fill-current" : ""}`} />
              </button>
            </div>

            {/* Main Active Image Display */}
            <div className="relative aspect-square w-full rounded-2xl bg-white border border-natural-beige/60 overflow-hidden flex items-center justify-center shadow-xs">
              {currentImage ? (
                <Image
                  src={currentImage}
                  alt={product.name}
                  fill
                  sizes="(max-width: 768px) 100vw, 50vw"
                  className="object-contain p-4 transition-all duration-300"
                  priority
                />
              ) : (
                <div className="flex flex-col items-center justify-center text-olive-green/40 p-6 text-center">
                  <ShoppingBag className="h-20 w-20 mb-2 stroke-[1.25]" />
                  <span className="text-xs font-semibold text-coffee-brown/50">
                    {product.brand}
                  </span>
                </div>
              )}

              {product.productType === "used" && (
                <div className="absolute bottom-3 left-3 flex items-center gap-1.5 rounded-lg bg-coffee-brown/90 px-2.5 py-1 text-xs text-warm-ivory font-medium backdrop-blur-xs">
                  <ShieldCheck className="h-3.5 w-3.5 text-sage-green" />
                  <span>30-Point Inspected</span>
                </div>
              )}
            </div>

            {/* Thumbnail Row (if multiple images) */}
            {images.length > 1 ? (
              <div className="flex items-center gap-2.5 mt-4 overflow-x-auto pb-1 pt-1">
                {images.map((img, idx) => (
                  <button
                    key={idx}
                    type="button"
                    onClick={() => setSelectedImageIndex(idx)}
                    className={`relative h-16 w-16 shrink-0 rounded-xl bg-white overflow-hidden border-2 transition-all cursor-pointer ${
                      selectedImageIndex === idx
                        ? "border-olive-green shadow-xs ring-1 ring-olive-green/30 scale-102"
                        : "border-natural-beige opacity-70 hover:opacity-100"
                    }`}
                  >
                    <Image
                      src={img}
                      alt={`${product.name} thumbnail ${idx + 1}`}
                      fill
                      sizes="64px"
                      className="object-contain p-1"
                    />
                  </button>
                ))}
              </div>
            ) : (
              <div className="mt-4 text-center text-[11px] text-coffee-brown/50">
                Verified ElectroMart Product
              </div>
            )}
          </div>

          {/* Right Column: Product Info & Actions */}
          <div className="p-6 sm:p-8 flex flex-col justify-between">
            <div>
              {/* Category & Brand */}
              <div className="flex items-center justify-between text-xs text-coffee-brown/60 mb-1.5">
                <span className="font-bold uppercase tracking-wider text-olive-green">
                  {product.brand}
                </span>
                <span className="capitalize">{product.category.replace(/-/g, " ")}</span>
              </div>

              {/* Title */}
              <Link
                href={`/products/${product.slug}`}
                onClick={onClose}
                className="group/title block"
              >
                <h2
                  id="quick-view-title"
                  className="text-xl sm:text-2xl font-extrabold text-coffee-brown group-hover/title:text-olive-green tracking-tight leading-snug transition-colors"
                >
                  {product.name}
                </h2>
              </Link>

              {/* Rating & Reviews */}
              <div className="mt-2.5 flex items-center gap-2 text-xs">
                <div className="flex items-center gap-1 text-terracotta">
                  <Star className="h-4 w-4 fill-current" />
                  <span className="font-bold text-coffee-brown">
                    {product.rating ? product.rating.toFixed(1) : "5.0"}
                  </span>
                </div>
                <span className="text-coffee-brown/30">•</span>
                <span className="text-coffee-brown/70 font-medium">
                  {product.reviewCount || 0} customer reviews
                </span>
                <span className="text-coffee-brown/30">•</span>
                <span className="text-emerald-700 font-semibold flex items-center gap-1">
                  <CheckCircle2 className="h-3 w-3" />
                  Verified Tech
                </span>
              </div>

              {/* Price Block */}
              <div className="mt-4 p-3.5 rounded-2xl bg-warm-ivory/50 border border-natural-beige/70 flex items-baseline justify-between">
                <div>
                  <div className="flex items-baseline gap-2.5">
                    <span className="text-2xl sm:text-3xl font-extrabold text-coffee-brown">
                      {formatCurrency(product.price)}
                    </span>
                    {product.originalPrice > product.price && (
                      <span className="text-sm font-semibold text-coffee-brown/50 line-through">
                        {formatCurrency(product.originalPrice)}
                      </span>
                    )}
                  </div>
                  {product.originalPrice > product.price && (
                    <span className="text-[11px] font-bold text-terracotta mt-0.5 block">
                      Save {formatCurrency(product.originalPrice - product.price)} ({discountPercent}% off)
                    </span>
                  )}
                </div>

                {/* Stock Status Badge */}
                <div>
                  {inStock ? (
                    <div className="flex items-center gap-1.5 px-3 py-1 rounded-full bg-emerald-50 text-emerald-800 border border-emerald-200 text-xs font-bold">
                      <span className="relative flex h-2 w-2">
                        <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75" />
                        <span className="relative inline-flex rounded-full h-2 w-2 bg-emerald-500" />
                      </span>
                      <span>In Stock ({product.stock})</span>
                    </div>
                  ) : (
                    <div className="flex items-center gap-1 px-3 py-1 rounded-full bg-red-50 text-red-700 border border-red-200 text-xs font-bold">
                      <AlertCircle className="h-3.5 w-3.5" />
                      <span>Out of Stock</span>
                    </div>
                  )}
                </div>
              </div>

              {/* Description */}
              <div className="mt-4">
                <h4 className="text-xs font-bold uppercase tracking-wider text-coffee-brown/70 mb-1">
                  Description
                </h4>
                <p className="text-xs sm:text-sm text-coffee-brown/80 leading-relaxed line-clamp-3">
                  {product.description || "High-performance consumer electronics certified with ElectroMart quality inspection and warranty coverage."}
                </p>
              </div>

              {/* Specifications / Highlights */}
              {product.specifications && Object.keys(product.specifications).length > 0 && (
                <div className="mt-4">
                  <h4 className="text-xs font-bold uppercase tracking-wider text-coffee-brown/70 mb-2">
                    Key Specifications
                  </h4>
                  <div className="grid grid-cols-2 gap-2 text-xs">
                    {Object.entries(product.specifications).slice(0, 4).map(([key, val]) => (
                      <div
                        key={key}
                        className="p-2 rounded-xl bg-warm-ivory/30 border border-natural-beige/60"
                      >
                        <span className="text-[10px] text-coffee-brown/60 uppercase block font-semibold truncate">
                          {key}
                        </span>
                        <span className="font-bold text-coffee-brown truncate block">
                          {val}
                        </span>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* Service Badges */}
              <div className="mt-4 grid grid-cols-2 gap-2 text-[11px] text-coffee-brown/75 pt-3 border-t border-natural-beige/50">
                <div className="flex items-center gap-1.5">
                  <Truck className="h-3.5 w-3.5 text-olive-green shrink-0" />
                  <span>Free Express Delivery</span>
                </div>
                <div className="flex items-center gap-1.5">
                  <RotateCcw className="h-3.5 w-3.5 text-olive-green shrink-0" />
                  <span>7-Day Easy Returns</span>
                </div>
              </div>
            </div>

            {/* Bottom Actions: Quantity Selector & Add to Cart */}
            <div className="mt-6 pt-5 border-t border-natural-beige">
              <div className="flex items-center gap-3">
                {/* Quantity Controls */}
                <div className="flex items-center rounded-xl border border-natural-beige bg-warm-ivory/30 p-1">
                  <button
                    type="button"
                    onClick={() => handleQuantityChange(-1)}
                    disabled={quantity <= 1 || !inStock}
                    aria-label="Decrease quantity"
                    className="flex h-8 w-8 items-center justify-center rounded-lg text-coffee-brown hover:bg-white transition-colors disabled:opacity-30 disabled:cursor-not-allowed cursor-pointer"
                  >
                    <Minus className="h-3.5 w-3.5" />
                  </button>
                  <span className="w-10 text-center font-bold text-sm text-coffee-brown">
                    {quantity}
                  </span>
                  <button
                    type="button"
                    onClick={() => handleQuantityChange(1)}
                    disabled={quantity >= maxStock || !inStock}
                    aria-label="Increase quantity"
                    className="flex h-8 w-8 items-center justify-center rounded-lg text-coffee-brown hover:bg-white transition-colors disabled:opacity-30 disabled:cursor-not-allowed cursor-pointer"
                  >
                    <Plus className="h-3.5 w-3.5" />
                  </button>
                </div>

                {/* Add to Cart Button */}
                <button
                  type="button"
                  onClick={handleAddToCart}
                  disabled={!inStock || isAdding}
                  className={`flex-1 inline-flex items-center justify-center gap-2 rounded-xl py-3 px-5 text-sm font-bold text-white shadow-sm transition-all cursor-pointer ${
                    addedSuccess
                      ? "bg-emerald-600 ring-2 ring-emerald-300 scale-98"
                      : inStock
                      ? "bg-blue-600 hover:bg-blue-500 active:scale-98 shadow-md shadow-blue-600/30"
                      : "bg-slate-200 text-slate-400 cursor-not-allowed"
                  }`}
                >
                  {addedSuccess ? (
                    <>
                      <Check className="h-4 w-4 text-pure-white" />
                      <span>Added to Cart!</span>
                    </>
                  ) : (
                    <>
                      <ShoppingBag className="h-4 w-4" />
                      <span>{inStock ? "Add to Cart" : "Out of Stock"}</span>
                    </>
                  )}
                </button>
              </div>

              {/* View Full Details Button */}
              <div className="mt-3">
                <Link
                  href={`/products/${product.slug}`}
                  onClick={onClose}
                  className="w-full inline-flex items-center justify-center gap-2 rounded-xl py-2.5 px-4 text-xs sm:text-sm font-bold text-coffee-brown bg-warm-ivory/80 hover:bg-natural-beige/80 border border-natural-beige transition-all group active:scale-98 shadow-2xs"
                >
                  <span>View Full Details & Specifications</span>
                  <ArrowRight className="h-4 w-4 group-hover:translate-x-1 transition-transform" />
                </Link>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
