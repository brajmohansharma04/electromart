"use client";

import React from "react";
import Image from "next/image";
import Link from "next/link";
import { 
  ShieldCheck, 
  Truck, 
  RotateCcw, 
  ArrowRight, 
  CheckCircle2, 
  Sparkles, 
  Star,
  Award,
  Zap,
  Flame,
  Tag
} from "lucide-react";
import Container from "@/components/common/Container";

export default function HeroSection() {
  return (
    <section className="relative overflow-hidden pt-2 pb-6 sm:pb-10">
      <Container>
        <div className="relative rounded-3xl bg-gradient-to-br from-[#0F172A] via-[#1E293B] to-[#0A0F1D] border border-slate-700/60 p-6 sm:p-10 lg:p-14 overflow-hidden shadow-2xl text-white">
          
          {/* Animated Ambient Blue Mesh Background Orbs */}
          <div className="absolute -top-32 -right-32 h-[450px] w-[450px] rounded-full bg-blue-600/25 blur-3xl pointer-events-none animate-mesh-drift" />
          <div className="absolute -bottom-32 -left-32 h-[450px] w-[450px] rounded-full bg-sky-500/20 blur-3xl pointer-events-none animate-mesh-drift [animation-delay:4s]" />
          <div className="absolute top-1/2 left-1/3 -translate-y-1/2 h-80 w-80 rounded-full bg-indigo-500/15 blur-3xl pointer-events-none animate-pulse-subtle" />

          {/* Subtle Cyber Grid Overlay */}
          <div 
            className="absolute inset-0 opacity-[0.04] pointer-events-none"
            style={{
              backgroundImage: `radial-gradient(circle at 1px 1px, #38BDF8 1px, transparent 0)`,
              backgroundSize: "28px 28px",
            }}
          />

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-center relative z-10">
            {/* Left Column: Headlines, CTAs, Highlights */}
            <div className="lg:col-span-7 flex flex-col justify-center">
              
              {/* Top Tagline Badge */}
              <div className="inline-flex items-center gap-2 mb-4 self-start">
                <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-blue-600/90 text-white text-[11px] font-bold tracking-wide shadow-md shadow-blue-600/30">
                  <Zap className="h-3.5 w-3.5 fill-current text-sky-300" />
                  <span>2026 Tech Collection</span>
                </span>
                <span className="flex items-center gap-1 text-xs font-semibold uppercase tracking-wider text-sky-400">
                  <Sparkles className="h-3.5 w-3.5 text-sky-400" />
                  <span>Verified Premium Electronics</span>
                </span>
              </div>

              {/* Main Headline */}
              <h1 className="text-3xl sm:text-5xl lg:text-6xl font-black tracking-tight text-white leading-[1.12]">
                Upgrade Your World with <br />
                <span className="bg-gradient-to-r from-blue-400 via-sky-300 to-white bg-clip-text text-transparent">
                  Smart Technology
                </span>
              </h1>

              {/* Subtitle / Value Proposition */}
              <p className="mt-4 sm:mt-5 text-base sm:text-lg text-slate-300 leading-relaxed max-w-xl font-normal">
                Discover flagship smartphones, high-performance laptops, immersive audio gear, and everyday accessories with verified 30-point inspection and guaranteed express shipping.
              </p>

              {/* Action Buttons */}
              <div className="mt-7 sm:mt-8 flex flex-wrap items-center gap-3 sm:gap-4">
                <Link
                  href="/products"
                  className="group inline-flex items-center justify-center gap-2.5 rounded-2xl bg-blue-600 hover:bg-blue-500 text-white px-7 py-3.5 text-sm font-bold shadow-lg shadow-blue-600/35 hover:shadow-blue-500/50 transition-all duration-200 cursor-pointer active:scale-95"
                >
                  <span>Shop Now</span>
                  <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-1" />
                </Link>

                <Link
                  href="/products?deals=true"
                  className="inline-flex items-center justify-center gap-2 rounded-2xl bg-white/10 hover:bg-white/15 text-white border border-white/20 px-6 py-3.5 text-sm font-bold backdrop-blur-sm shadow-xs transition-all duration-200 cursor-pointer hover:border-sky-400/50"
                >
                  <Tag className="h-4 w-4 text-sky-400" />
                  <span>Explore Deals</span>
                </Link>

                <Link
                  href="/used-products"
                  className="group inline-flex items-center justify-center gap-2 rounded-2xl bg-sky-500/10 hover:bg-sky-500/20 text-sky-300 border border-sky-400/30 px-5 py-3.5 text-sm font-bold transition-all duration-200 cursor-pointer"
                >
                  <Flame className="h-4 w-4 text-sky-400 group-hover:scale-110 transition-transform" />
                  <span>Pre-Owned Tech</span>
                  <span className="ml-1 px-1.5 py-0.5 rounded-md bg-blue-600 text-white text-[10px] font-black">
                    -50%
                  </span>
                </Link>
              </div>

              {/* Trust Pillars Strip */}
              <div className="mt-10 pt-6 border-t border-slate-700/80 grid grid-cols-2 sm:grid-cols-4 gap-4 text-xs font-medium">
                <div className="flex items-center gap-2.5">
                  <div className="flex h-8 w-8 items-center justify-center rounded-xl bg-blue-500/10 text-sky-400 border border-blue-500/20 shrink-0">
                    <ShieldCheck className="h-4.5 w-4.5" />
                  </div>
                  <div>
                    <span className="font-bold block text-white text-xs">Genuine Products</span>
                    <span className="text-slate-400 text-[10px] sm:text-[11px]">100% Authentic</span>
                  </div>
                </div>

                <div className="flex items-center gap-2.5">
                  <div className="flex h-8 w-8 items-center justify-center rounded-xl bg-blue-500/10 text-sky-400 border border-blue-500/20 shrink-0">
                    <RotateCcw className="h-4.5 w-4.5" />
                  </div>
                  <div>
                    <span className="font-bold block text-white text-xs">Easy Returns</span>
                    <span className="text-slate-400 text-[10px] sm:text-[11px]">7-Day Policy</span>
                  </div>
                </div>

                <div className="flex items-center gap-2.5">
                  <div className="flex h-8 w-8 items-center justify-center rounded-xl bg-blue-500/10 text-sky-400 border border-blue-500/20 shrink-0">
                    <Truck className="h-4.5 w-4.5" />
                  </div>
                  <div>
                    <span className="font-bold block text-white text-xs">Fast Delivery</span>
                    <span className="text-slate-400 text-[10px] sm:text-[11px]">Over ₹999 Free</span>
                  </div>
                </div>

                <div className="flex items-center gap-2.5">
                  <div className="flex h-8 w-8 items-center justify-center rounded-xl bg-blue-500/10 text-sky-400 border border-blue-500/20 shrink-0">
                    <Award className="h-4.5 w-4.5" />
                  </div>
                  <div>
                    <span className="font-bold block text-white text-xs">Brand Warranty</span>
                    <span className="text-slate-400 text-[10px] sm:text-[11px]">Full Coverage</span>
                  </div>
                </div>
              </div>

            </div>

            {/* Right Column: Hero Visuals with Floating Glass Cards */}
            <div className="lg:col-span-5 relative mt-4 lg:mt-0">
              <div className="relative mx-auto w-full max-w-lg lg:max-w-none aspect-4/3 sm:aspect-square rounded-3xl overflow-hidden bg-slate-800 border border-slate-700/80 shadow-2xl transition-transform duration-500 hover:scale-[1.01]">
                <Image
                  src="https://images.unsplash.com/photo-1519389950473-47ba0277781c?auto=format&fit=crop&w=1200&q=80"
                  alt="ElectroMart Smart Technology Hardware Setup"
                  fill
                  priority
                  sizes="(max-width: 1024px) 100vw, 600px"
                  className="object-cover transition-transform duration-700 hover:scale-105"
                />

                {/* Subtle Gradient Vignette */}
                <div className="absolute inset-0 bg-gradient-to-t from-slate-950/80 via-transparent to-black/20 pointer-events-none" />

                {/* Floating Widget 1: Certified 30-Point Quality (Top Left) */}
                <div className="absolute top-4 left-4 rounded-2xl bg-slate-900/90 text-white p-3.5 backdrop-blur-md shadow-xl border border-slate-700 max-w-[210px] animate-float-slow">
                  <div className="flex items-center gap-2 text-[11px] font-bold text-sky-400">
                    <span className="flex h-2 w-2 rounded-full bg-sky-400 animate-ping" />
                    <CheckCircle2 className="h-3.5 w-3.5 text-sky-400" />
                    <span>Verified Quality</span>
                  </div>
                  <p className="mt-1.5 text-xs text-slate-300 leading-snug">
                    Save up to <strong className="text-sky-400 font-extrabold">50% off</strong> on 30-point verified electronics.
                  </p>
                </div>

                {/* Floating Widget 2: Tested & Certified (Bottom Right) */}
                <div className="absolute bottom-4 right-4 rounded-2xl bg-blue-950/90 text-white p-3.5 backdrop-blur-md shadow-xl border border-blue-800/80 max-w-[200px] animate-float-reverse">
                  <div className="flex items-center gap-1.5 text-xs font-bold text-sky-300">
                    <div className="h-2.5 w-2.5 rounded-full bg-blue-500" />
                    <span>Certified Devices</span>
                  </div>
                  <p className="mt-1 text-[11px] text-slate-300 leading-snug">
                    6-Month warranty on refurbished smartphones & laptops.
                  </p>
                </div>

                {/* Floating Widget 3: Live Rating Badge (Bottom Left) */}
                <div className="absolute bottom-4 left-4 rounded-2xl bg-slate-900/90 text-white px-3.5 py-2 backdrop-blur-md shadow-lg border border-slate-700 flex items-center gap-2">
                  <div className="flex items-center text-amber-400">
                    <Star className="h-4 w-4 fill-current" />
                  </div>
                  <div className="text-left">
                    <span className="text-xs font-extrabold text-white block leading-tight">4.9 / 5.0</span>
                    <span className="text-[10px] text-slate-400">12,000+ Reviews</span>
                  </div>
                </div>

              </div>
            </div>

          </div>
        </div>
      </Container>
    </section>
  );
}
