"use client";

import React from "react";
import { ShieldCheck, Truck, RotateCcw, Lock, Headphones, Sparkles, CheckCircle2 } from "lucide-react";
import Container from "@/components/common/Container";

export default function CustomerBenefits() {
  const benefits = [
    {
      icon: ShieldCheck,
      title: "Genuine Products",
      subtitle: "100% Authentic Tech",
      description: "Direct manufacturer partnerships and strict 30-point diagnostics to guarantee original hardware and optics.",
      accent: "text-blue-600",
      badgeBg: "bg-blue-50",
      borderAccent: "hover:border-blue-500",
    },
    {
      icon: Lock,
      title: "Secure Payments",
      subtitle: "256-Bit SSL Encrypted",
      description: "Bank-grade encrypted checkout protecting every transaction via UPI, Cards, Net Banking, and instant refunds.",
      accent: "text-indigo-600",
      badgeBg: "bg-indigo-50",
      borderAccent: "hover:border-indigo-500",
    },
    {
      icon: Truck,
      title: "Fast Delivery",
      subtitle: "Free on Orders Over ₹999",
      description: "Shock-proof tamper-evident packaging with real-time SMS tracking and nationwide express dispatch.",
      accent: "text-sky-600",
      badgeBg: "bg-sky-50",
      borderAccent: "hover:border-sky-500",
    },
    {
      icon: RotateCcw,
      title: "Easy Returns",
      subtitle: "7-Day Replacement Guarantee",
      description: "Hassle-free demo window with quick doorstep pickup and instant replacements if condition doesn't match.",
      accent: "text-emerald-600",
      badgeBg: "bg-emerald-50",
      borderAccent: "hover:border-emerald-500",
    },
    {
      icon: Headphones,
      title: "Customer Support",
      subtitle: "24/7 Priority Helpline",
      description: "Dedicated electronics specialists available round-the-clock via toll-free helpline, chat, and email.",
      accent: "text-amber-600",
      badgeBg: "bg-amber-50",
      borderAccent: "hover:border-amber-500",
    },
  ];

  return (
    <section className="py-6 sm:py-10">
      <Container>
        <div className="rounded-3xl bg-slate-50 border border-slate-200/80 p-6 sm:p-10 lg:p-12 relative overflow-hidden">
          
          {/* Section Header */}
          <div className="text-center max-w-2xl mx-auto mb-8 sm:mb-10">
            <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-blue-50 text-blue-700 border border-blue-200/80 text-xs font-bold uppercase tracking-wider mb-2">
              <Sparkles className="h-3 w-3 text-blue-600" />
              <span>The ElectroMart Promise</span>
            </div>
            <h2 className="text-2xl sm:text-3xl lg:text-4xl font-black tracking-tight text-slate-900">
              Why Choose ElectroMart
            </h2>
            <p className="mt-2 text-xs sm:text-sm text-slate-500 leading-relaxed">
              We eliminate guesswork from electronics shopping through transparent diagnostics, guaranteed authenticity, and dedicated customer care.
            </p>
          </div>

          {/* 5 Trust Cards Grid */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4 sm:gap-5">
            {benefits.map((b) => {
              const Icon = b.icon;
              return (
                <div
                  key={b.title}
                  className={`group rounded-2xl bg-white border border-slate-200 p-5 flex flex-col justify-between transition-all duration-300 hover:shadow-xl hover:shadow-blue-500/10 hover:-translate-y-1.5 ${b.borderAccent}`}
                >
                  <div>
                    <div className="flex items-center justify-between mb-3.5">
                      <div className={`flex h-11 w-11 items-center justify-center rounded-2xl ${b.badgeBg} ${b.accent} transition-transform duration-300 group-hover:scale-110 shadow-xs`}>
                        <Icon className="h-5 w-5" />
                      </div>
                      <span className="flex h-5 w-5 items-center justify-center rounded-full bg-slate-100 text-blue-600 text-[10px]">
                        <CheckCircle2 className="h-3.5 w-3.5" />
                      </span>
                    </div>

                    <h3 className="text-sm font-bold text-slate-800 group-hover:text-blue-600 transition-colors">
                      {b.title}
                    </h3>
                    <span className="text-[10px] font-bold text-blue-600 uppercase tracking-wide block mt-0.5">
                      {b.subtitle}
                    </span>
                    <p className="mt-2 text-xs text-slate-500 leading-relaxed">
                      {b.description}
                    </p>
                  </div>
                </div>
              );
            })}
          </div>

        </div>
      </Container>
    </section>
  );
}
