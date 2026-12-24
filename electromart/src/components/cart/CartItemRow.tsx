"use client";

import React from "react";
import Link from "next/link";
import Image from "next/image";
import { Plus, Minus, Trash2, ShoppingBag, ShieldCheck } from "lucide-react";
import { CartItem } from "@/types/cart.types";
import { formatCurrency } from "@/utils/formatCurrency";
import Badge from "@/components/common/Badge";

interface CartItemRowProps {
  item: CartItem;
  onUpdateQuantity: (productId: string, quantity: number) => void;
  onRemove: (productId: string) => void;
}

export default function CartItemRow({
  item,
  onUpdateQuantity,
  onRemove,
}: CartItemRowProps) {
  const { product, quantity } = item;

  const itemTotal = product.price * quantity;
  const originalItemTotal = (product.originalPrice || product.price) * quantity;
  const hasDiscount = originalItemTotal > itemTotal;

  const hasImage =
    product.images &&
    product.images.length > 0 &&
    (product.images[0].startsWith("/") || product.images[0].startsWith("http"));

  return (
    <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 p-4 sm:p-5 rounded-2xl bg-white border border-natural-beige transition-all hover:shadow-xs">
      
      {/* Product Image & Info */}
      <div className="flex items-center gap-4 w-full sm:w-auto">
        <Link
          href={`/products/${product.slug}`}
          className="relative h-20 w-20 sm:h-24 sm:w-24 shrink-0 rounded-xl bg-warm-ivory/50 border border-natural-beige overflow-hidden flex items-center justify-center p-2"
        >
          {hasImage ? (
            <Image
              src={product.images[0]}
              alt={product.name}
              fill
              sizes="96px"
              className="object-contain p-1"
            />
          ) : (
            <ShoppingBag className="h-8 w-8 text-olive-green/40" />
          )}
        </Link>

        <div className="flex flex-col gap-1 flex-1">
          <div className="flex items-center gap-2">
            <span className="text-[11px] font-bold uppercase tracking-wider text-coffee-brown/60">
              {product.brand}
            </span>
            {product.productType === "new" ? (
              <Badge variant="new" size="sm">
                New
              </Badge>
            ) : (
              <Badge variant="used" size="sm">
                {product.condition || "Used"}
              </Badge>
            )}
          </div>

          <Link
            href={`/products/${product.slug}`}
            className="text-sm font-bold text-coffee-brown hover:text-olive-green transition-colors line-clamp-1 sm:line-clamp-2"
          >
            {product.name}
          </Link>

          {product.productType === "used" && (
            <div className="flex items-center gap-1 text-[11px] text-olive-green font-medium">
              <ShieldCheck className="h-3 w-3" />
              <span>30-Point Inspected</span>
              {product.batteryHealth && <span>• {product.batteryHealth}% Battery</span>}
            </div>
          )}

          <div className="sm:hidden mt-1 flex items-baseline gap-2">
            <span className="text-sm font-bold text-coffee-brown">
              {formatCurrency(itemTotal)}
            </span>
            {hasDiscount && (
              <span className="text-xs text-coffee-brown/50 line-through">
                {formatCurrency(originalItemTotal)}
              </span>
            )}
          </div>
        </div>
      </div>

      {/* Right Column: Quantity Controls + Price + Remove */}
      <div className="flex items-center justify-between sm:justify-end gap-6 w-full sm:w-auto pt-3 sm:pt-0 border-t sm:border-t-0 border-natural-beige">
        {/* Quantity Controls */}
        <div className="flex items-center border border-natural-beige rounded-xl bg-warm-ivory/40 p-1">
          <button
            type="button"
            onClick={() => onUpdateQuantity(product.id, quantity - 1)}
            disabled={quantity <= 1}
            aria-label="Decrease quantity"
            className="flex h-7 w-7 items-center justify-center rounded-lg hover:bg-natural-beige text-coffee-brown disabled:opacity-30 cursor-pointer transition-colors"
          >
            <Minus className="h-3.5 w-3.5" />
          </button>
          <span className="w-8 text-center text-xs font-bold text-coffee-brown">
            {quantity}
          </span>
          <button
            type="button"
            onClick={() => onUpdateQuantity(product.id, quantity + 1)}
            disabled={quantity >= product.stock}
            aria-label="Increase quantity"
            className="flex h-7 w-7 items-center justify-center rounded-lg hover:bg-natural-beige text-coffee-brown disabled:opacity-30 cursor-pointer transition-colors"
          >
            <Plus className="h-3.5 w-3.5" />
          </button>
        </div>

        {/* Desktop Price */}
        <div className="hidden sm:flex flex-col items-end min-w-[90px]">
          <span className="text-base font-bold text-coffee-brown">
            {formatCurrency(itemTotal)}
          </span>
          {hasDiscount && (
            <span className="text-xs text-coffee-brown/50 line-through">
              {formatCurrency(originalItemTotal)}
            </span>
          )}
          <span className="text-[10px] text-coffee-brown/60">
            {formatCurrency(product.price)} each
          </span>
        </div>

        {/* Delete Button */}
        <button
          type="button"
          onClick={() => onRemove(product.id)}
          aria-label={`Remove ${product.name} from cart`}
          className="p-2 text-coffee-brown/40 hover:text-terracotta transition-colors cursor-pointer rounded-lg hover:bg-terracotta/10"
        >
          <Trash2 className="h-4 w-4" />
        </button>
      </div>

    </div>
  );
}
