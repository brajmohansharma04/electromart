"use client";

import React from "react";
import Link from "next/link";
import { Sparkles, ArrowRight, ShieldCheck } from "lucide-react";
import Container from "@/components/common/Container";

const brands = [
  { name: "Apple", tagline: "iPhones & MacBooks", category: "Flagship Ecosystem" },
  { name: "Samsung", tagline: "Galaxy 5G & Displays", category: "AMOLED Innovations" },
  { name: "Sony", tagline: "ANC Audio & Cameras", category: "High-Res Sound" },
  { name: "Dell", tagline: "XPS & Precision Laptops", category: "Pro Computing" },
  { name: "TitanTech", tagline: "Performance Smartphones", category: "Mobile Flagships" },
  { name: "AudioPro", tagline: "Studio Earbuds & Headsets", category: "Acoustic Gear" },
  { name: "ChronoFit", tagline: "Smart Fitness Watches", category: "Biometric Wearables" },
  { name: "LumiHome", tagline: "Smart Ambient Lighting", category: "Connected Tech" },
  { name: "PowerCore", tagline: "GaN Fast Chargers", category: "High-Speed Power" },
  { name: "SecureVision", tagline: "360° AI Security Cameras", category: "Smart Surveillance" },
  { name: "HyperLink", tagline: "Wi-Fi 6 Gigabit Routers", category: "Gigabit Networking" },
  { name: "SoundWave", tagline: "Party Speakers & Soundbars", category: "Dolby Audio" },
  { name: "KeyCraft", tagline: "Mechanical Keyboards & Mice", category: "Ergonomic Peripherals" },
];

export default function BrandShowcase() {
  return (
    <section className="py-6 sm:py-10 overflow-hidden">
      <Container>
        {/* Section Header */}
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-6 sm:mb-8">
          <div>
            <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-blue-50 text-blue-700 border border-blue-200/80 text-xs font-bold uppercase tracking-wider mb-2">
              <Sparkles className="h-3 w-3 text-blue-600" />
              <span>Official & Certified Brands</span>
            </div>
            <h2 className="text-2xl sm:text-3xl font-black tracking-tight text-slate-900">
              Explore by Trusted Brand
            </h2>
            <p className="mt-1 text-xs sm:text-sm text-slate-500 max-w-xl">
              Shop industry-leading electronics brands backed by manufacturer and ElectroMart 30-point warranties.
            </p>
          </div>

          <Link
            href="/products#popular-brands"
            className="group inline-flex items-center gap-1.5 text-xs sm:text-sm font-bold text-blue-600 hover:text-blue-700 transition-colors self-start sm:self-auto cursor-pointer"
          >
            <span>Explore All Brands</span>
            <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-1" />
          </Link>
        </div>
      </Container>

      {/* Infinite Seamless Marquee Slider with Hover Pause */}
      <div className="relative w-full py-2">
        {/* Left & Right Gradient Fade Edges */}
        <div className="absolute left-0 top-0 bottom-0 w-16 sm:w-32 bg-gradient-to-r from-[#F8FAFC] to-transparent z-10 pointer-events-none" />
        <div className="absolute right-0 top-0 bottom-0 w-16 sm:w-32 bg-gradient-to-l from-[#F8FAFC] to-transparent z-10 pointer-events-none" />

        <div className="flex animate-marquee gap-4">
          {/* Repeat twice for continuous seamless loop */}
          {[...brands, ...brands].map((brand, index) => (
            <Link
              key={`${brand.name}-${index}`}
              href={`/products?brand=${encodeURIComponent(brand.name)}`}
              className="group flex flex-col justify-between rounded-2xl bg-white border border-slate-200 p-4 min-w-[200px] sm:min-w-[240px] transition-all duration-300 hover:shadow-xl hover:shadow-blue-500/10 hover:border-blue-500 hover:-translate-y-1 cursor-pointer shrink-0"
            >
              <div className="flex items-center justify-between gap-2">
                <span className="text-base sm:text-lg font-black tracking-tight text-slate-800 group-hover:text-blue-600 transition-colors">
                  {brand.name}
                </span>
                <span className="flex h-5 w-5 items-center justify-center rounded-full bg-blue-50 text-blue-600 text-[10px] group-hover:bg-blue-600 group-hover:text-white transition-colors">
                  <ShieldCheck className="h-3 w-3" />
                </span>
              </div>

              <div className="mt-3 pt-3 border-t border-slate-100">
                <span className="text-[10px] font-bold uppercase tracking-wider text-blue-600 block">
                  {brand.category}
                </span>
                <span className="text-xs text-slate-500 line-clamp-1 mt-0.5">
                  {brand.tagline}
                </span>
              </div>
            </Link>
          ))}
        </div>
      </div>
    </section>
  );
}
