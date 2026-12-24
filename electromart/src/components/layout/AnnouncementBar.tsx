"use client";

import React, { useState, useEffect } from "react";
import { usePathname } from "next/navigation";
import Link from "next/link";
import { Sparkles, X, ChevronRight, Truck, ShieldCheck, Tag } from "lucide-react";

const announcements = [
  {
    icon: Sparkles,
    prefix: "ElectroMart Special:",
    text: "Discover Quality New & Pre-Owned Electronics at Better Prices! Verified 30-Point Inspection.",
    cta: "Explore Store",
    href: "/products",
  },
  {
    icon: Truck,
    prefix: "Limited Time Offer:",
    text: "Free Express Delivery on all orders over ₹999 + Instant Dispatch across India.",
    cta: "Shop Deals",
    href: "/products?deals=true",
  },
  {
    icon: Tag,
    prefix: "Welcome Reward:",
    text: "Use code ELECTRO10 at checkout for an extra 10% discount on your order.",
    cta: "Claim 10% Off",
    href: "/products",
  },
  {
    icon: ShieldCheck,
    prefix: "Refurbished Tech:",
    text: "Save up to 50% on certified pre-owned smartphones and laptops with 6-month warranty.",
    cta: "Shop Pre-Owned",
    href: "/used-products",
  },
];

export default function AnnouncementBar() {
  const [isOpen, setIsOpen] = useState(true);
  const [isClosing, setIsClosing] = useState(false);
  const [currentIndex, setCurrentIndex] = useState(0);
  const [fadeState, setFadeState] = useState(true);
  const pathname = usePathname();

  // Auto-rotate announcement every 5 seconds
  useEffect(() => {
    if (!isOpen) return;
    const interval = setInterval(() => {
      setFadeState(false);
      setTimeout(() => {
        setCurrentIndex((prev) => (prev + 1) % announcements.length);
        setFadeState(true);
      }, 300);
    }, 5500);

    return () => clearInterval(interval);
  }, [isOpen]);

  const handleDismiss = () => {
    setIsClosing(true);
    setTimeout(() => {
      setIsOpen(false);
    }, 350);
  };

  // Hide announcement bar completely inside admin portal or when dismissed
  if (pathname?.startsWith("/admin") || !isOpen) return null;

  const current = announcements[currentIndex];
  const Icon = current.icon;

  return (
    <div
      className={`relative bg-gradient-to-r from-blue-700 via-blue-600 to-indigo-700 px-4 py-2 text-center text-xs font-medium text-white shadow-xs transition-all duration-300 ${
        isClosing ? "opacity-0 -translate-y-full max-h-0 py-0 overflow-hidden" : "opacity-100 max-h-16"
      }`}
    >
      <div className="mx-auto flex max-w-7xl items-center justify-center gap-2 sm:gap-3">
        <div
          className={`flex items-center justify-center gap-2 transition-all duration-300 ${
            fadeState ? "opacity-100 translate-y-0" : "opacity-0 -translate-y-1.5"
          }`}
        >
          <span className="flex h-5 w-5 items-center justify-center rounded-full bg-white/15 text-warm-ivory shrink-0">
            <Icon className="h-3 w-3 animate-pulse" />
          </span>

          <p className="line-clamp-1 text-[11px] sm:text-xs">
            <strong className="font-bold tracking-tight text-white mr-1">
              {current.prefix}
            </strong>
            <span className="text-warm-ivory/95">{current.text}</span>
          </p>

          <Link
            href={current.href}
            className="hidden sm:inline-flex items-center gap-0.5 rounded-full bg-white/20 hover:bg-white/30 px-2.5 py-0.5 text-[10px] font-bold text-white transition-colors cursor-pointer ml-1.5 shrink-0"
          >
            <span>{current.cta}</span>
            <ChevronRight className="h-3 w-3" />
          </Link>
        </div>
      </div>

      <button
        type="button"
        onClick={handleDismiss}
        aria-label="Dismiss announcement"
        className="absolute right-3 top-1/2 -translate-y-1/2 p-1 text-warm-ivory/80 hover:text-white hover:bg-white/10 rounded-md cursor-pointer transition-all active:scale-90"
      >
        <X className="h-3.5 w-3.5" />
      </button>
    </div>
  );
}
