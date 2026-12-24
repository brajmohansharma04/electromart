"use client";

import React from "react";
import Image from "next/image";
import Link from "next/link";
import { 
  ShieldCheck, 
  Award, 
  RotateCcw, 
  ArrowRight, 
  CheckCircle2, 
  Battery, 
  Cpu, 
  Sparkles,
  Percent
} from "lucide-react";
import Container from "@/components/common/Container";

export default function PromoBanner() {
  return (
    <section className="py-6 sm:py-10">
      <Container>
        <div className="relative rounded-3xl bg-gradient-to-r from-[#0F172A] via-[#1E293B] to-[#0A0F1D] text-white border border-slate-700/80 overflow-hidden shadow-2xl">
          
          {/* Subtle Ambient Decorative Glows */}
          <div className="absolute top-0 right-0 h-96 w-96 rounded-full bg-blue-600/20 blur-3xl pointer-events-none" />
          <div className="absolute bottom-0 left-0 h-96 w-96 rounded-full bg-sky-500/20 blur-3xl pointer-events-none" />

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-center p-6 sm:p-10 lg:p-14 relative z-10">
            
            {/* Left Content */}
            <div className="lg:col-span-7">
              <div className="inline-flex items-center gap-2 mb-4 self-start">
                <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-blue-600 text-white text-[11px] font-black uppercase tracking-wider shadow-xs">
                  <Percent className="h-3 w-3" />
                  <span>Save Up to 50%</span>
                </span>
                <span className="text-xs font-bold text-sky-400 uppercase tracking-wider">
                  Verified Pre-Owned Program
                </span>
              </div>

              <h2 className="text-2xl sm:text-4xl lg:text-5xl font-black tracking-tight text-white leading-tight">
                Quality You Can Trust. <br className="hidden sm:inline" />
                <span className="text-sky-300">Certified Pre-Owned</span> Tech.
              </h2>

              <p className="mt-4 text-xs sm:text-base text-slate-300 leading-relaxed max-w-xl">
                Every pre-owned smartphone, laptop, and smartwatch is inspected across 30 technical checkpoints — verifying battery health, optical cameras, logic boards, and display integrity.
              </p>

              {/* Checkpoint Highlights */}
              <div className="mt-6 grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs font-semibold text-slate-200">
                <div className="flex items-center gap-2.5 rounded-2xl bg-white/5 border border-white/10 p-3 backdrop-blur-xs">
                  <div className="flex h-7 w-7 items-center justify-center rounded-xl bg-blue-500/20 text-sky-300 shrink-0">
                    <ShieldCheck className="h-4 w-4" />
                  </div>
                  <span>30-Point Diagnostics</span>
                </div>

                <div className="flex items-center gap-2.5 rounded-2xl bg-white/5 border border-white/10 p-3 backdrop-blur-xs">
                  <div className="flex h-7 w-7 items-center justify-center rounded-xl bg-blue-500/20 text-sky-300 shrink-0">
                    <Award className="h-4 w-4" />
                  </div>
                  <span>6-Month Warranty</span>
                </div>

                <div className="flex items-center gap-2.5 rounded-2xl bg-white/5 border border-white/10 p-3 backdrop-blur-xs">
                  <div className="flex h-7 w-7 items-center justify-center rounded-xl bg-blue-500/20 text-sky-300 shrink-0">
                    <RotateCcw className="h-4 w-4" />
                  </div>
                  <span>7-Day Returns</span>
                </div>
              </div>

              {/* CTA Buttons */}
              <div className="mt-8 flex flex-wrap items-center gap-3.5">
                <Link
                  href="/used-products"
                  className="group inline-flex items-center justify-center gap-2 rounded-2xl bg-blue-600 hover:bg-blue-500 text-white px-6 py-3.5 text-xs sm:text-sm font-bold shadow-lg shadow-blue-600/30 transition-all duration-200 cursor-pointer active:scale-95"
                >
                  <span>Shop Certified Pre-Owned</span>
                  <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-1" />
                </Link>

                <Link
                  href="/about"
                  className="inline-flex items-center justify-center gap-2 rounded-2xl bg-white/10 hover:bg-white/15 text-white border border-white/15 px-5 py-3.5 text-xs sm:text-sm font-bold transition-all duration-200 cursor-pointer"
                >
                  <Sparkles className="h-4 w-4 text-sky-400" />
                  <span>How We Test Devices</span>
                </Link>
              </div>
            </div>

            {/* Right Visual Image */}
            <div className="lg:col-span-5 relative mt-4 lg:mt-0">
              <div className="relative aspect-4/3 w-full rounded-3xl overflow-hidden border border-slate-700 shadow-2xl bg-slate-900">
                <Image
                  src="https://images.unsplash.com/photo-1550009158-9ebf69173e03?auto=format&fit=crop&w=1000&q=80"
                  alt="ElectroMart Technical Inspection"
                  fill
                  sizes="(max-width: 1024px) 100vw, 550px"
                  className="object-cover transition-transform duration-700 hover:scale-105"
                />
                <div className="absolute inset-0 bg-linear-to-t from-coffee-dark/85 via-coffee-dark/20 to-transparent pointer-events-none" />

                {/* Floating Inspection Card */}
                <div className="absolute bottom-4 left-4 right-4 rounded-2xl bg-coffee-brown/90 backdrop-blur-md p-3.5 border border-white/10 text-xs text-warm-ivory">
                  <div className="flex items-center justify-between">
                    <span className="font-bold text-sage-green flex items-center gap-1.5">
                      <CheckCircle2 className="h-4 w-4 text-emerald-400" />
                      100% Functional Diagnostics
                    </span>
                    <span className="text-[10px] text-white/60">Strict Standards</span>
                  </div>
                  <p className="text-[11px] text-warm-ivory/80 mt-1 leading-snug">
                    Display touch sensitivity, battery cycles, microphones, cameras, and connectivity pass prior to packaging.
                  </p>
                </div>
              </div>
            </div>

          </div>
        </div>
      </Container>
    </section>
  );
}
