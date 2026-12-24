"use client";

import React from "react";
import Link from "next/link";
import { Heart, ArrowRight } from "lucide-react";
import Container from "@/components/common/Container";
import Breadcrumbs from "@/components/common/Breadcrumbs";
import WishlistCard from "@/components/wishlist/WishlistCard";
import { useWishlist } from "@/hooks/useWishlist";

export default function WishlistPage() {
  const {
    wishlist,
    removeFromWishlist,
    moveToCart,
    totalWishlistItems,
    isHydrated,
  } = useWishlist();

  if (!isHydrated) {
    return (
      <div className="py-12 sm:py-16">
        <Container>
          <div className="rounded-3xl bg-white border border-natural-beige p-12 text-center text-xs text-coffee-brown/60">
            Loading your wishlist...
          </div>
        </Container>
      </div>
    );
  }

  const isEmpty = wishlist.length === 0;

  return (
    <div className="py-6 sm:py-10">
      <Container>
        <div className="mb-4">
          <Breadcrumbs items={[{ label: "Saved Wishlist" }]} />
        </div>

        {isEmpty ? (
          /* Empty Wishlist State */
          <div className="rounded-3xl bg-white border border-natural-beige p-10 sm:p-16 text-center flex flex-col items-center justify-center my-6 max-w-2xl mx-auto shadow-xs">
            <div className="flex h-20 w-20 items-center justify-center rounded-3xl bg-warm-ivory text-terracotta mb-5">
              <Heart className="h-10 w-10 stroke-[1.5]" />
            </div>

            <h1 className="text-2xl sm:text-3xl font-extrabold text-coffee-brown tracking-tight">
              Your Wishlist is Empty
            </h1>

            <p className="mt-2 text-xs sm:text-sm text-coffee-brown/70 leading-relaxed max-w-md">
              Save products by tapping the heart icon on any card. Your saved electronics will be stored here safely across sessions.
            </p>

            <div className="mt-8 flex flex-wrap items-center justify-center gap-3">
              <Link
                href="/products"
                className="inline-flex items-center gap-2 rounded-2xl bg-olive-green hover:bg-olive-dark text-pure-white px-6 py-3 text-xs sm:text-sm font-bold shadow-sm transition-all cursor-pointer"
              >
                <span>Browse Products</span>
                <ArrowRight className="h-4 w-4" />
              </Link>
              <Link
                href="/used-products"
                className="inline-flex items-center gap-2 rounded-2xl border border-natural-beige hover:bg-natural-beige text-coffee-brown px-6 py-3 text-xs sm:text-sm font-semibold transition-all cursor-pointer"
              >
                <span>Shop Certified Pre-Owned</span>
              </Link>
            </div>

            {/* Quick Categories */}
            <div className="mt-10 pt-6 border-t border-natural-beige w-full">
              <span className="text-xs font-bold uppercase tracking-wider text-coffee-brown/60 block mb-3">
                Trending Categories
              </span>
              <div className="flex flex-wrap justify-center gap-2">
                {[
                  { name: "Smartphones", slug: "smartphones" },
                  { name: "Laptops", slug: "laptops" },
                  { name: "Audio Gear", slug: "headphones" },
                  { name: "Smartwatches", slug: "smart-watches" },
                  { name: "Gaming", slug: "gaming-accessories" },
                ].map((c) => (
                  <Link
                    key={c.slug}
                    href={`/products?category=${c.slug}`}
                    className="rounded-xl bg-warm-ivory/80 px-3 py-1.5 text-xs text-coffee-brown hover:bg-natural-beige transition-colors"
                  >
                    {c.name}
                  </Link>
                ))}
              </div>
            </div>
          </div>
        ) : (
          /* Active Wishlist Content */
          <div className="flex flex-col gap-6">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-4 border-b border-natural-beige">
              <div>
                <h1 className="text-2xl sm:text-3xl font-extrabold text-coffee-brown tracking-tight">
                  Saved Wishlist
                </h1>
                <p className="text-xs sm:text-sm text-coffee-brown/70 mt-1">
                  You have <strong className="text-coffee-brown">{totalWishlistItems}</strong> saved products.
                </p>
              </div>

              <Link
                href="/products"
                className="text-xs font-bold text-olive-green hover:underline"
              >
                + Add More Products
              </Link>
            </div>

            {/* Products Grid */}
            <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-5 sm:gap-6">
              {wishlist.map((product) => (
                <WishlistCard
                  key={product.id}
                  product={product}
                  onMoveToCart={moveToCart}
                  onRemove={removeFromWishlist}
                />
              ))}
            </div>
          </div>
        )}
      </Container>
    </div>
  );
}
