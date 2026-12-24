"use client";

import React, { useState, useEffect } from "react";
import Link from "next/link";
import Image from "next/image";
import { 
  Flame, 
  Clock, 
  ArrowRight, 
  Sparkles, 
  ShoppingBag, 
  Star, 
  Zap, 
  Percent,
  CheckCircle2,
  ShieldCheck 
} from "lucide-react";
import Container from "@/components/common/Container";
import ProductCard from "@/components/common/ProductCard";
import { Product } from "@/types/product.types";
import { products as fallbackProducts } from "@/data/products";
import { formatCurrency } from "@/utils/formatCurrency";
import { useStore } from "@/providers/StoreProvider";
import { useToast } from "@/components/common/Toast";
import { API_BASE_URL } from "@/config/api";

export default function DealsSection() {
  const [dealProducts, setDealProducts] = useState<Product[]>([]);
  const [timeLeft, setTimeLeft] = useState({ hours: 8, minutes: 42, seconds: 19 });
  const { addToCart } = useStore();
  const { showToast } = useToast();

  // Load live deal products from backend
  useEffect(() => {
    let isMounted = true;

    fetch(`${API_BASE_URL}/api/products?deals=true&limit=6`)
      .then((r) => r.json())
      .then((data) => {
        if (!isMounted) return;
        if (data.success && Array.isArray(data.data) && data.data.length > 0) {
          setDealProducts(data.data);
        } else {
          // Fallback to local products with discounts
          const discounted = fallbackProducts.filter(
            (p) => (p.discount && p.discount > 0) || (p.originalPrice && p.originalPrice > p.price)
          );
          setDealProducts(discounted.slice(0, 4));
        }
      })
      .catch(() => {
        if (!isMounted) return;
        const discounted = fallbackProducts.filter(
          (p) => (p.discount && p.discount > 0) || (p.originalPrice && p.originalPrice > p.price)
        );
        setDealProducts(discounted.slice(0, 4));
      });

    return () => {
      isMounted = false;
    };
  }, []);

  // Live countdown timer to end-of-day flash deals
  useEffect(() => {
    const calculateTimeLeft = () => {
      const now = new Date();
      const endOfDay = new Date();
      endOfDay.setHours(23, 59, 59, 999);
      const diff = endOfDay.getTime() - now.getTime();

      if (diff > 0) {
        const hours = Math.floor((diff / (1000 * 60 * 60)) % 24);
        const minutes = Math.floor((diff / 1000 / 60) % 60);
        const seconds = Math.floor((diff / 1000) % 60);
        setTimeLeft({ hours, minutes, seconds });
      }
    };

    calculateTimeLeft();
    const timer = setInterval(calculateTimeLeft, 1000);
    return () => clearInterval(timer);
  }, []);

  const spotlight = dealProducts[0];

  return (
    <section className="py-6 sm:py-10">
      <Container>
        <div className="relative rounded-3xl bg-gradient-to-br from-[#0F172A] via-[#1E293B] to-[#0A0F1D] text-white border border-slate-700/80 p-6 sm:p-10 lg:p-12 overflow-hidden shadow-2xl">
          
          {/* Subtle Ambient Backing Glows */}
          <div className="absolute top-0 right-0 h-96 w-96 rounded-full bg-blue-600/20 blur-3xl pointer-events-none" />
          <div className="absolute bottom-0 left-0 h-96 w-96 rounded-full bg-sky-500/20 blur-3xl pointer-events-none" />

          {/* Section Header with Countdown Timer */}
          <div className="relative z-10 flex flex-col lg:flex-row lg:items-center justify-between gap-6 pb-8 border-b border-slate-700/80">
            <div>
              <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-blue-500/20 text-sky-300 text-xs font-bold uppercase tracking-wider mb-2 border border-blue-400/30">
                <Flame className="h-3.5 w-3.5 text-sky-400 animate-pulse" />
                <span>Special Offers & Price Drops</span>
              </div>
              <h2 className="text-2xl sm:text-3xl lg:text-4xl font-black tracking-tight text-white">
                Deals of the Day
              </h2>
              <p className="mt-1 text-xs sm:text-sm text-slate-300 max-w-xl">
                Verified genuine electronics with instant price markdowns. Grab flagship smartphones and gadgets before prices reset.
              </p>
            </div>

            {/* Countdown Timer Display */}
            <div className="flex items-center gap-3 self-start lg:self-auto">
              <div className="flex items-center gap-1.5 text-xs text-slate-300 mr-1">
                <Clock className="h-4 w-4 text-sky-400" />
                <span className="font-semibold uppercase tracking-wider text-[11px]">Offer expires:</span>
              </div>

              <div className="flex items-center gap-2 text-center">
                <div className="flex flex-col items-center justify-center h-12 w-12 sm:h-14 sm:w-14 rounded-2xl bg-slate-800/80 backdrop-blur-md border border-slate-700">
                  <span className="text-base sm:text-lg font-black text-white leading-none">
                    {String(timeLeft.hours).padStart(2, "0")}
                  </span>
                  <span className="text-[9px] text-slate-400 uppercase font-semibold mt-1">Hrs</span>
                </div>
                <span className="text-lg font-bold text-slate-500">:</span>

                <div className="flex flex-col items-center justify-center h-12 w-12 sm:h-14 sm:w-14 rounded-2xl bg-slate-800/80 backdrop-blur-md border border-slate-700">
                  <span className="text-base sm:text-lg font-black text-white leading-none">
                    {String(timeLeft.minutes).padStart(2, "0")}
                  </span>
                  <span className="text-[9px] text-slate-400 uppercase font-semibold mt-1">Min</span>
                </div>
                <span className="text-lg font-bold text-slate-500">:</span>

                <div className="flex flex-col items-center justify-center h-12 w-12 sm:h-14 sm:w-14 rounded-2xl bg-slate-800/80 backdrop-blur-md border border-slate-700">
                  <span className="text-base sm:text-lg font-black text-sky-400 leading-none">
                    {String(timeLeft.seconds).padStart(2, "0")}
                  </span>
                  <span className="text-[9px] text-slate-400 uppercase font-semibold mt-1">Sec</span>
                </div>
              </div>
            </div>
          </div>

          {/* Deals Layout: Spotlight on Left, Deals Grid on Right */}
          <div className="relative z-10 grid grid-cols-1 lg:grid-cols-12 gap-6 pt-8">
            {/* Left Column: Big Spotlight Deal */}
            {spotlight && (
              <div className="lg:col-span-5 flex flex-col justify-between rounded-2xl bg-slate-900/70 border border-slate-700/80 p-5 sm:p-6 backdrop-blur-sm">
                <div>
                  <div className="flex items-center justify-between gap-2 mb-3">
                    <span className="inline-flex items-center gap-1 rounded-md bg-blue-600 px-2.5 py-1 text-[11px] font-black text-white shadow-xs">
                      <Percent className="h-3 w-3" />
                      SAVE {spotlight.discount || Math.round(((spotlight.originalPrice - spotlight.price) / spotlight.originalPrice) * 100)}%
                    </span>
                    <span className="text-xs text-emerald-400 font-bold flex items-center gap-1">
                      <ShieldCheck className="h-3.5 w-3.5" />
                      Verified Stock
                    </span>
                  </div>

                  <div className="relative aspect-16/10 w-full overflow-hidden rounded-xl bg-slate-950/40 my-3">
                    <Image
                      src={spotlight.images[0] || "https://images.unsplash.com/photo-1511707171634-5f897ff02aa9?auto=format&fit=crop&w=600&q=80"}
                      alt={spotlight.name}
                      fill
                      sizes="(max-width: 1024px) 100vw, 400px"
                      className="object-cover transition-transform duration-500 hover:scale-105"
                    />
                  </div>

                  <div className="mt-4">
                    <span className="text-[11px] font-bold uppercase tracking-wider text-sky-400 block">
                      {spotlight.brand} • {spotlight.condition}
                    </span>
                    <h3 className="text-lg sm:text-xl font-bold text-white mt-1 line-clamp-2">
                      {spotlight.name}
                    </h3>
                    <p className="text-xs text-slate-300 mt-1 line-clamp-2">
                      {spotlight.description}
                    </p>
                  </div>
                </div>

                <div className="mt-6 pt-4 border-t border-slate-700/80 flex items-center justify-between gap-4">
                  <div>
                    <div className="flex items-baseline gap-2">
                      <span className="text-xl sm:text-2xl font-black text-sky-300">
                        {formatCurrency(spotlight.price)}
                      </span>
                      {spotlight.originalPrice > spotlight.price && (
                        <span className="text-xs text-slate-400 line-through">
                          {formatCurrency(spotlight.originalPrice)}
                        </span>
                      )}
                    </div>
                    <span className="text-[10px] text-slate-400">Includes GST & Warranty</span>
                  </div>

                  <button
                    type="button"
                    onClick={() => {
                      addToCart(spotlight, 1);
                      showToast("Added to Cart", `${spotlight.name} has been added to your cart.`, "success");
                    }}
                    className="inline-flex items-center gap-2 rounded-xl bg-blue-600 hover:bg-blue-500 text-white px-5 py-2.5 text-xs font-bold transition-all active:scale-95 cursor-pointer shadow-md shadow-blue-600/30"
                  >
                    <ShoppingBag className="h-4 w-4" />
                    <span>Claim Deal</span>
                  </button>
                </div>
              </div>
            )}

            {/* Right Column: Other Flash Deal Cards */}
            <div className="lg:col-span-7 grid grid-cols-1 sm:grid-cols-2 gap-4">
              {dealProducts.slice(1, 5).map((product) => (
                <div key={`deal-${product.id}`} className="bg-white rounded-2xl overflow-hidden shadow-md">
                  <ProductCard product={product} />
                </div>
              ))}
            </div>
          </div>

          {/* Bottom Bar: Explore All Deals */}
          <div className="relative z-10 mt-8 pt-6 border-t border-slate-700/80 flex flex-col sm:flex-row items-center justify-between gap-4 text-center sm:text-left">
            <div className="flex items-center gap-2 text-xs text-slate-300">
              <Zap className="h-4 w-4 text-sky-400 shrink-0" />
              <span>Flash deals refresh every 24 hours. Express free delivery on orders over ₹999.</span>
            </div>

            <Link
              href="/products?deals=true"
              className="inline-flex items-center gap-2 text-xs font-bold text-sky-400 hover:text-sky-300 transition-colors"
            >
              <span>Explore All Deals ({dealProducts.length}+)</span>
              <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </div>

        </div>
      </Container>
    </section>
  );
}
