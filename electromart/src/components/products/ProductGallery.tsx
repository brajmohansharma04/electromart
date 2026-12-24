"use client";

import React, { useState } from "react";
import Image from "next/image";
import { ShieldCheck, ShoppingBag } from "lucide-react";
import Badge from "@/components/common/Badge";
import { Product } from "@/types/product.types";

interface ProductGalleryProps {
  product: Product;
}

export default function ProductGallery({ product }: ProductGalleryProps) {
  const images = product.images && product.images.length > 0 ? product.images : [];
  const [activeIndex, setActiveIndex] = useState(0);

  const discountPercent =
    product.originalPrice > product.price
      ? Math.round(((product.originalPrice - product.price) / product.originalPrice) * 100)
      : product.discount || 0;

  const activeImage = images[activeIndex];

  return (
    <div className="flex flex-col gap-4">
      {/* Main Large Display Image */}
      <div className="relative aspect-square w-full rounded-2xl bg-white border border-natural-beige p-6 overflow-hidden shadow-xs flex items-center justify-center">
        {/* Badges Over Main Image */}
        <div className="absolute top-4 left-4 z-10 flex flex-wrap gap-2">
          {product.productType === "new" ? (
            <Badge variant="new" size="md">
              Brand New
            </Badge>
          ) : (
            <Badge variant="used" size="md">
              Used • {product.condition || "Verified"}
            </Badge>
          )}

          {discountPercent > 0 && (
            <Badge variant="sale" size="md">
              {discountPercent}% OFF
            </Badge>
          )}
        </div>

        {/* 30-Point Inspected Tag */}
        {product.productType === "used" && (
          <div className="absolute bottom-4 left-4 z-10 flex items-center gap-1.5 rounded-xl bg-coffee-brown/95 px-3 py-1.5 text-xs text-warm-ivory font-semibold shadow-md backdrop-blur-xs">
            <ShieldCheck className="h-4 w-4 text-sage-green" />
            <span>30-Point Inspected Device</span>
          </div>
        )}

        {activeImage ? (
          <Image
            src={activeImage}
            alt={`${product.name} - View ${activeIndex + 1}`}
            fill
            priority
            sizes="(max-width: 1024px) 100vw, 500px"
            className="object-contain p-6 transition-all duration-300"
          />
        ) : (
          <div className="flex flex-col items-center justify-center text-olive-green/40">
            <ShoppingBag className="h-24 w-24 mb-3" />
            <span className="text-sm font-medium text-coffee-brown/60">{product.brand}</span>
          </div>
        )}
      </div>

      {/* Thumbnails Row */}
      {images.length > 1 && (
        <div className="flex items-center gap-3 overflow-x-auto pb-2">
          {images.map((img, idx) => (
            <button
              key={idx}
              type="button"
              onClick={() => setActiveIndex(idx)}
              className={`relative h-20 w-20 shrink-0 rounded-xl bg-white border overflow-hidden p-1.5 transition-all cursor-pointer ${
                activeIndex === idx
                  ? "border-olive-green ring-2 ring-olive-green/40 shadow-xs"
                  : "border-natural-beige hover:border-olive-green/40 opacity-75 hover:opacity-100"
              }`}
            >
              <Image
                src={img}
                alt={`${product.name} thumbnail ${idx + 1}`}
                fill
                sizes="80px"
                className="object-contain p-1"
              />
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
