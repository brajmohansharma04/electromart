"use client";

import React from "react";
import Link from "next/link";
import Image from "next/image";
import { Trash2, ShoppingBag, Star, ShieldCheck } from "lucide-react";
import { Product } from "@/types/product.types";
import { formatCurrency } from "@/utils/formatCurrency";
import Badge from "@/components/common/Badge";

interface WishlistCardProps {
  product: Product;
  onMoveToCart: (product: Product) => void;
  onRemove: (productId: string) => void;
}

export default function WishlistCard({
  product,
  onMoveToCart,
  onRemove,
}: WishlistCardProps) {
  const discountPercent =
    product.originalPrice > product.price
      ? Math.round(((product.originalPrice - product.price) / product.originalPrice) * 100)
      : product.discount || 0;

  const hasImage =
    product.images &&
    product.images.length > 0 &&
    (product.images[0].startsWith("/") || product.images[0].startsWith("http"));

  return (
    <div className="group relative flex flex-col rounded-2xl bg-white border border-natural-beige p-4 transition-all duration-200 hover:shadow-md hover:border-olive-green/40">
      {/* Top Header: Badge + Remove */}
      <div className="flex items-center justify-between gap-2 mb-2">
        <div className="flex items-center gap-1.5">
          {product.productType === "new" ? (
            <Badge variant="new" size="sm">
              New
            </Badge>
          ) : (
            <Badge variant="used" size="sm">
              {product.condition || "Used"}
            </Badge>
          )}

          {discountPercent > 0 && (
            <Badge variant="sale" size="sm">
              {discountPercent}% OFF
            </Badge>
          )}
        </div>

        <button
          type="button"
          onClick={() => onRemove(product.id)}
          aria-label={`Remove ${product.name} from wishlist`}
          className="p-1.5 rounded-lg text-coffee-brown/40 hover:text-terracotta hover:bg-terracotta/10 transition-colors cursor-pointer"
        >
          <Trash2 className="h-4 w-4" />
        </button>
      </div>

      {/* Product Image */}
      <Link
        href={`/products/${product.slug}`}
        className="relative aspect-square w-full rounded-xl bg-warm-ivory/50 overflow-hidden flex items-center justify-center my-2 p-2"
      >
        {hasImage ? (
          <Image
            src={product.images[0]}
            alt={product.name}
            fill
            sizes="(max-width: 768px) 100vw, (max-width: 1200px) 50vw, 25vw"
            className="object-contain p-2 transition-transform duration-300 group-hover:scale-105"
          />
        ) : (
          <ShoppingBag className="h-12 w-12 text-olive-green/40" />
        )}

        {product.productType === "used" && (
          <div className="absolute bottom-2 left-2 flex items-center gap-1 rounded-md bg-coffee-brown/90 px-2 py-0.5 text-[10px] text-warm-ivory font-medium backdrop-blur-xs">
            <ShieldCheck className="h-3 w-3 text-sage-green" />
            <span>Inspected</span>
          </div>
        )}
      </Link>

      {/* Brand & Title */}
      <div className="mt-1 text-xs font-semibold uppercase tracking-wider text-coffee-brown/60">
        {product.brand}
      </div>

      <Link
        href={`/products/${product.slug}`}
        className="mt-1 text-sm font-bold text-coffee-brown hover:text-olive-green transition-colors line-clamp-2 min-h-[2.5rem]"
      >
        {product.name}
      </Link>

      {/* Rating */}
      <div className="mt-1 flex items-center gap-1 text-xs text-coffee-brown/70">
        <Star className="h-3.5 w-3.5 fill-current text-terracotta" />
        <span className="font-semibold text-coffee-brown">{product.rating.toFixed(1)}</span>
        <span>•</span>
        <span>{product.reviewCount} reviews</span>
      </div>

      {/* Price & Move to Cart Button */}
      <div className="mt-4 pt-3 border-t border-natural-beige flex flex-col gap-2.5">
        <div className="flex items-baseline gap-2">
          <span className="text-base font-bold text-coffee-brown">
            {formatCurrency(product.price)}
          </span>
          {product.originalPrice > product.price && (
            <span className="text-xs text-coffee-brown/50 line-through">
              {formatCurrency(product.originalPrice)}
            </span>
          )}
        </div>

        <button
          type="button"
          onClick={() => onMoveToCart(product)}
          className="w-full inline-flex items-center justify-center gap-2 rounded-xl bg-olive-green hover:bg-olive-dark text-pure-white py-2.5 px-3 text-xs font-bold shadow-xs transition-all active:scale-95 cursor-pointer"
        >
          <ShoppingBag className="h-3.5 w-3.5" />
          <span>Move to Cart</span>
        </button>
      </div>
    </div>
  );
}
