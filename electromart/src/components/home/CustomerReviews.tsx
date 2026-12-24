"use client";

import React, { useState, useEffect } from "react";
import { Star, ShieldCheck, ChevronLeft, ChevronRight, Quote, Sparkles, CheckCircle2 } from "lucide-react";
import Container from "@/components/common/Container";

interface Review {
  id: string;
  name: string;
  location: string;
  rating: number;
  date: string;
  productName: string;
  productType: "Brand New" | "Certified Pre-Owned";
  comment: string;
}

const customerReviews: Review[] = [
  {
    id: "rev-1",
    name: "Rahul Sharma",
    location: "Bengaluru, Karnataka",
    rating: 5,
    date: "18 Nov 2026",
    productName: "Titan Phone 15 Pro Max (Refurbished)",
    productType: "Certified Pre-Owned",
    comment: "Was skeptical about pre-owned electronics online, but the device arrived in immaculate condition. Battery health was at 98%, optical lenses were spotless, and the 30-point inspection card was included in the box. Saved ₹24,000 compared to retail!",
  },
  {
    id: "rev-2",
    name: "Pooja Deshmukh",
    location: "Pune, Maharashtra",
    rating: 5,
    date: "14 Nov 2026",
    productName: "NovaBook 15 Pro Laptop (Intel Core Ultra)",
    productType: "Brand New",
    comment: "Ordered on Tuesday, delivered Thursday via express courier. Packaging was tamper-proof and double-cushioned. The laptop is blistering fast and authentic manufacturer warranty got registered immediately.",
  },
  {
    id: "rev-3",
    name: "Amit Patel",
    location: "Ahmedabad, Gujarat",
    rating: 5,
    date: "10 Nov 2026",
    productName: "SonicMax ANC Wireless Headphones",
    productType: "Brand New",
    comment: "The active noise cancellation is comparable to flagship studio headsets costing twice as much. Battery life comfortably hits 40 hours with ANC enabled. ElectroMart's customer care was very prompt with answering queries.",
  },
  {
    id: "rev-4",
    name: "Vikram Sengupta",
    location: "Kolkata, West Bengal",
    rating: 5,
    date: "05 Nov 2026",
    productName: "Apex Ultra 24 5G Flagship",
    productType: "Brand New",
    comment: "Incredible display clarity and snappy camera responsiveness. ElectroMart's checkout and order tracking experience is seamless. Real-time SMS notifications at every delivery stage kept me updated.",
  },
  {
    id: "rev-5",
    name: "Neha Sundaram",
    location: "Chennai, Tamil Nadu",
    rating: 5,
    date: "01 Nov 2026",
    productName: "ChronoFit Active Smartwatch",
    productType: "Brand New",
    comment: "Super lightweight, bright AMOLED screen outdoors in direct sunlight, and accurate heart rate sensors during running. The magnetic fast charger powers it from 10% to 100% in 45 minutes.",
  },
];

export default function CustomerReviews() {
  const [activeIndex, setActiveIndex] = useState(0);

  // Auto-slide every 6 seconds
  useEffect(() => {
    const timer = setInterval(() => {
      setActiveIndex((prev) => (prev + 1) % customerReviews.length);
    }, 6000);
    return () => clearInterval(timer);
  }, []);

  const handlePrev = () => {
    setActiveIndex((prev) => (prev - 1 + customerReviews.length) % customerReviews.length);
  };

  const handleNext = () => {
    setActiveIndex((prev) => (prev + 1) % customerReviews.length);
  };

  const current = customerReviews[activeIndex];

  return (
    <section className="py-6 sm:py-10">
      <Container>
        <div className="relative rounded-3xl bg-white border border-slate-200 p-6 sm:p-10 lg:p-12 shadow-sm overflow-hidden">
          
          {/* Subtle Ambient Decorative Accent */}
          <div className="absolute top-0 right-0 h-64 w-64 rounded-full bg-blue-500/10 blur-3xl pointer-events-none" />

          {/* Header */}
          <div className="flex flex-col md:flex-row md:items-end justify-between gap-6 pb-8 border-b border-slate-200">
            <div>
              <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-blue-50 text-blue-700 border border-blue-200/80 text-xs font-bold uppercase tracking-wider mb-2">
                <Sparkles className="h-3 w-3 text-blue-600" />
                <span>Verified Buyer Feedback</span>
              </div>
              <h2 className="text-2xl sm:text-3xl lg:text-4xl font-black tracking-tight text-slate-900">
                Loved by Tech Enthusiasts Nationwide
              </h2>
              <p className="mt-1 text-xs sm:text-sm text-slate-500 max-w-xl">
                Read genuine purchase experiences from customers who ordered certified brand-new and pre-owned devices.
              </p>
            </div>

            {/* Overall Rating Pill */}
            <div className="flex items-center gap-4 bg-blue-50/80 rounded-2xl p-3 border border-blue-100 self-start md:self-auto">
              <div className="text-3xl font-black text-blue-700 leading-none">4.9</div>
              <div>
                <div className="flex items-center text-amber-500 mb-0.5">
                  {[...Array(5)].map((_, i) => (
                    <Star key={i} className="h-3.5 w-3.5 fill-current" />
                  ))}
                </div>
                <span className="text-[11px] text-slate-600 font-semibold block">
                  1,420+ Verified Purchases
                </span>
              </div>
            </div>
          </div>

          {/* Active Testimonial Card */}
          <div className="relative pt-8">
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
              
              {/* Left Quote Section */}
              <div className="lg:col-span-8 flex flex-col justify-between">
                <div>
                  <Quote className="h-8 w-8 text-blue-500/30 mb-3" />
                  <p className="text-sm sm:text-lg text-slate-800 font-medium leading-relaxed italic">
                    &ldquo;{current.comment}&rdquo;
                  </p>
                </div>

                <div className="mt-6 flex flex-wrap items-center justify-between gap-4 pt-4 border-t border-slate-200">
                  <div>
                    <div className="flex items-center gap-2">
                      <span className="text-sm sm:text-base font-bold text-slate-900">
                        {current.name}
                      </span>
                      <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200 text-[10px] font-bold px-2 py-0.5">
                        <CheckCircle2 className="h-3 w-3" />
                        Verified Buyer
                      </span>
                    </div>
                    <span className="text-[11px] text-slate-500 block mt-0.5">
                      {current.location} • Reviewed on {current.date}
                    </span>
                  </div>

                  <div className="text-right">
                    <span className="text-xs font-bold text-slate-800 block">
                      {current.productName}
                    </span>
                    <span className="text-[10px] font-bold text-blue-600 uppercase tracking-wider">
                      {current.productType}
                    </span>
                  </div>
                </div>
              </div>

              {/* Right Interactive Carousel Controls */}
              <div className="lg:col-span-4 flex flex-col items-center justify-center border-t lg:border-t-0 lg:border-l border-slate-200 pt-6 lg:pt-0 lg:pl-8">
                <div className="flex items-center gap-1.5 text-amber-500 mb-4">
                  {[...Array(current.rating)].map((_, i) => (
                    <Star key={i} className="h-5 w-5 fill-current" />
                  ))}
                </div>

                <span className="text-xs font-bold text-slate-600 mb-4">
                  Review {activeIndex + 1} of {customerReviews.length}
                </span>

                <div className="flex items-center gap-3">
                  <button
                    type="button"
                    onClick={handlePrev}
                    aria-label="Previous customer review"
                    className="flex h-10 w-10 items-center justify-center rounded-xl bg-white border border-slate-200 text-slate-700 hover:border-blue-500 hover:text-blue-600 transition-colors cursor-pointer shadow-xs active:scale-95"
                  >
                    <ChevronLeft className="h-5 w-5" />
                  </button>

                  <div className="flex items-center gap-1.5">
                    {customerReviews.map((_, i) => (
                      <button
                        key={i}
                        type="button"
                        onClick={() => setActiveIndex(i)}
                        aria-label={`Jump to review ${i + 1}`}
                        className={`h-2 rounded-full transition-all cursor-pointer ${
                          activeIndex === i ? "w-6 bg-blue-600" : "w-2 bg-slate-200 hover:bg-slate-400"
                        }`}
                      />
                    ))}
                  </div>

                  <button
                    type="button"
                    onClick={handleNext}
                    aria-label="Next customer review"
                    className="flex h-10 w-10 items-center justify-center rounded-xl bg-white border border-slate-200 text-slate-700 hover:border-blue-500 hover:text-blue-600 transition-colors cursor-pointer shadow-xs active:scale-95"
                  >
                    <ChevronRight className="h-5 w-5" />
                  </button>
                </div>
              </div>

            </div>
          </div>

        </div>
      </Container>
    </section>
  );
}
