"use client";

import React from "react";
import Link from "next/link";
import { ShoppingBag, ArrowRight, Trash2, ArrowLeft } from "lucide-react";
import Container from "@/components/common/Container";
import Breadcrumbs from "@/components/common/Breadcrumbs";
import CartItemRow from "@/components/cart/CartItemRow";
import OrderSummary from "@/components/cart/OrderSummary";
import { useCart } from "@/hooks/useCart";

export default function CartPage() {
  const {
    cart,
    updateQuantity,
    removeFromCart,
    clearCart,
    cartSummary,
    isHydrated,
  } = useCart();

  if (!isHydrated) {
    return (
      <div className="py-12 sm:py-16">
        <Container>
          <div className="rounded-3xl bg-white border border-natural-beige p-12 text-center text-xs text-coffee-brown/60">
            Loading your shopping cart...
          </div>
        </Container>
      </div>
    );
  }

  const isEmpty = cart.length === 0;

  return (
    <div className="py-6 sm:py-10">
      <Container>
        <div className="mb-4">
          <Breadcrumbs items={[{ label: "Shopping Cart" }]} />
        </div>

        {isEmpty ? (
          /* Empty Cart State */
          <div className="rounded-3xl bg-white border border-natural-beige p-10 sm:p-16 text-center flex flex-col items-center justify-center my-6 max-w-2xl mx-auto shadow-xs">
            <div className="flex h-20 w-20 items-center justify-center rounded-3xl bg-warm-ivory text-olive-green mb-5">
              <ShoppingBag className="h-10 w-10 stroke-[1.5]" />
            </div>

            <h1 className="text-2xl sm:text-3xl font-extrabold text-coffee-brown tracking-tight">
              Your Cart is Empty
            </h1>

            <p className="mt-2 text-xs sm:text-sm text-coffee-brown/70 leading-relaxed max-w-md">
              Looks like you haven&apos;t added any electronics to your cart yet. Discover high-quality new releases and verified pre-owned tech at unbeatable prices.
            </p>

            <div className="mt-8 flex flex-wrap items-center justify-center gap-3">
              <Link
                href="/products"
                className="inline-flex items-center gap-2 rounded-2xl bg-olive-green hover:bg-olive-dark text-pure-white px-6 py-3 text-xs sm:text-sm font-bold shadow-sm transition-all cursor-pointer"
              >
                <span>Explore All Products</span>
                <ArrowRight className="h-4 w-4" />
              </Link>
              <Link
                href="/used-products"
                className="inline-flex items-center gap-2 rounded-2xl border border-natural-beige hover:bg-natural-beige text-coffee-brown px-6 py-3 text-xs sm:text-sm font-semibold transition-all cursor-pointer"
              >
                <span>Shop Certified Used</span>
              </Link>
            </div>

            {/* Quick Category Suggestions */}
            <div className="mt-10 pt-6 border-t border-natural-beige w-full">
              <span className="text-xs font-bold uppercase tracking-wider text-coffee-brown/60 block mb-3">
                Popular Collections
              </span>
              <div className="flex flex-wrap justify-center gap-2">
                {[
                  { name: "Smartphones", slug: "smartphones" },
                  { name: "Laptops", slug: "laptops" },
                  { name: "Headphones", slug: "headphones" },
                  { name: "Smartwatches", slug: "smart-watches" },
                  { name: "Fast Chargers", slug: "computer-accessories" },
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
          /* Cart Active Content: Grid of Items + Order Summary */
          <div className="flex flex-col gap-6">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-4 border-b border-natural-beige">
              <div>
                <h1 className="text-2xl sm:text-3xl font-extrabold text-coffee-brown tracking-tight">
                  Shopping Cart
                </h1>
                <p className="text-xs sm:text-sm text-coffee-brown/70 mt-1">
                  You have <strong className="text-coffee-brown">{cartSummary.itemCount}</strong> items in your cart.
                </p>
              </div>

              <button
                type="button"
                onClick={clearCart}
                className="inline-flex items-center gap-1.5 text-xs font-semibold text-terracotta hover:underline self-start sm:self-auto cursor-pointer"
              >
                <Trash2 className="h-3.5 w-3.5" />
                <span>Clear All Items</span>
              </button>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
              {/* Left Column: Cart Items List */}
              <div className="lg:col-span-8 flex flex-col gap-4">
                {cart.map((item) => (
                  <CartItemRow
                    key={item.product.id}
                    item={item}
                    onUpdateQuantity={updateQuantity}
                    onRemove={removeFromCart}
                  />
                ))}

                <div className="mt-2 flex items-center justify-between pt-4 border-t border-natural-beige text-xs">
                  <Link
                    href="/products"
                    className="inline-flex items-center gap-1.5 font-bold text-olive-green hover:underline"
                  >
                    <ArrowLeft className="h-4 w-4" />
                    <span>Continue Browsing Products</span>
                  </Link>
                </div>
              </div>

              {/* Right Column: Order Summary */}
              <div className="lg:col-span-4">
                <OrderSummary summary={cartSummary} />
              </div>
            </div>
          </div>
        )}
      </Container>
    </div>
  );
}
