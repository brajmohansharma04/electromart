"use client";

import React, { useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { 
  Zap, 
  Mail, 
  Phone, 
  MapPin, 
  ShieldCheck, 
  RefreshCw, 
  Truck, 
  Clock,
  Loader2,
  CheckCircle2,
  AlertCircle
} from "lucide-react";
import Container from "../common/Container";
import { useToast } from "../common/Toast";
import { API_BASE_URL } from "@/config/api";

export default function Footer() {
  const pathname = usePathname();
  const { showToast } = useToast();

  const [email, setEmail] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [status, setStatus] = useState<"idle" | "success" | "error">("idle");
  const [message, setMessage] = useState<string | null>(null);

  // Hide customer storefront footer completely inside the admin portal
  if (pathname?.startsWith("/admin")) return null;

  const handleSubscribe = async (e: React.FormEvent) => {
    e.preventDefault();
    setMessage(null);

    const cleanEmail = email.trim().toLowerCase();
    if (!cleanEmail) {
      setStatus("error");
      setMessage("Please enter your email address.");
      showToast("Email Required", "Please enter a valid email address.", "warning");
      return;
    }

    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(cleanEmail)) {
      setStatus("error");
      setMessage("Please enter a valid email address (e.g. name@gmail.com).");
      showToast("Invalid Email", "Please provide a valid email format.", "warning");
      return;
    }

    setIsSubmitting(true);
    setStatus("idle");

    try {
      const res = await fetch(`${API_BASE_URL}/api/newsletter/subscribe`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email: cleanEmail }),
      });

      const data = await res.json();

      if (res.ok && data.success) {
        setStatus("success");
        setMessage(data.message || "Thank you for subscribing to ElectroMart deals!");
        setEmail("");
        showToast("Subscribed Successfully", data.message || "Welcome to ElectroMart exclusive deals!", "success");
      } else {
        setStatus("error");
        const errMsg = data.message || "Failed to process subscription. Please try again.";
        setMessage(errMsg);
        showToast("Notice", errMsg, "warning");
      }
    } catch {
      setStatus("error");
      const netMsg = "Connection error: Unable to contact subscription service.";
      setMessage(netMsg);
      showToast("Network Error", netMsg, "warning");
    } finally {
      setIsSubmitting(false);
    }
  };
  return (
    <footer className="border-t border-slate-800 bg-[#0B1120] text-slate-200">
      {/* Trust Badges Strip */}
      <div className="border-b border-slate-800/80 bg-[#070C18] py-8">
        <Container>
          <div className="grid grid-cols-2 gap-6 md:grid-cols-4 lg:gap-8">
            <div className="flex items-center gap-3.5">
              <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-blue-500/10 text-sky-400 border border-blue-500/20">
                <ShieldCheck className="h-5 w-5" />
              </div>
              <div>
                <h4 className="text-sm font-bold text-white">Genuine & Certified</h4>
                <p className="text-xs text-slate-400">100% authentic with 30-point check</p>
              </div>
            </div>

            <div className="flex items-center gap-3.5">
              <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-blue-500/10 text-blue-400 border border-blue-500/20">
                <Truck className="h-5 w-5" />
              </div>
              <div>
                <h4 className="text-sm font-bold text-white">Express Delivery</h4>
                <p className="text-xs text-slate-400">Fast & safe packaging nationwide</p>
              </div>
            </div>

            <div className="flex items-center gap-3.5">
              <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-blue-500/10 text-sky-400 border border-blue-500/20">
                <RefreshCw className="h-5 w-5" />
              </div>
              <div>
                <h4 className="text-sm font-bold text-white">Hassle-Free Returns</h4>
                <p className="text-xs text-slate-400">7-day replacement guarantee</p>
              </div>
            </div>

            <div className="flex items-center gap-3.5">
              <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-blue-500/10 text-emerald-400 border border-blue-500/20">
                <Clock className="h-5 w-5" />
              </div>
              <div>
                <h4 className="text-sm font-bold text-white">Dedicated Support</h4>
                <p className="text-xs text-slate-400">24/7 priority customer service</p>
              </div>
            </div>
          </div>
        </Container>
      </div>

      {/* Main Footer Links & Newsletter */}
      <div className="py-12 sm:py-16">
        <Container>
          <div className="grid grid-cols-1 gap-10 md:grid-cols-2 lg:grid-cols-5">
            {/* Brand Column */}
            <div className="lg:col-span-2">
              <Link href="/" className="inline-flex items-center gap-3">
                <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-gradient-to-br from-blue-500 to-blue-700 text-white shadow-md shadow-blue-500/25">
                  <Zap className="h-5 w-5 fill-current" />
                </div>
                <span className="text-2xl font-black tracking-tight text-white">
                  Electro<span className="text-sky-400">Mart</span>
                </span>
              </Link>
              <p className="mt-4 max-w-sm text-sm text-slate-400 leading-relaxed">
                Smart Technology. Better Choices. Your trusted marketplace for premium smartphones, laptops, audio, smart watches, and accessories with verified quality guarantee.
              </p>

              {/* Newsletter Form */}
              <div className="mt-6 max-w-md">
                <h4 className="text-xs font-bold uppercase tracking-wider text-sky-400">
                  Stay Updated with VIP Tech Offers
                </h4>
                <form
                  onSubmit={handleSubscribe}
                  className="mt-2.5 flex items-center gap-2"
                >
                  <input
                    type="email"
                    value={email}
                    onChange={(e) => {
                      setEmail(e.target.value);
                      if (status !== "idle") setStatus("idle");
                    }}
                    disabled={isSubmitting}
                    placeholder="Enter your email address"
                    className="w-full rounded-xl border border-slate-700 bg-slate-900/90 px-3.5 py-2.5 text-xs text-white placeholder:text-slate-500 focus:border-blue-500 focus:ring-1 focus:ring-blue-500 focus:outline-none disabled:opacity-50 transition-colors"
                  />
                  <button
                    type="submit"
                    disabled={isSubmitting}
                    className="shrink-0 inline-flex items-center justify-center gap-1.5 rounded-xl bg-blue-600 px-5 py-2.5 text-xs font-bold text-white transition-all hover:bg-blue-500 disabled:opacity-50 cursor-pointer shadow-md shadow-blue-600/30 active:scale-95"
                  >
                    {isSubmitting ? (
                      <>
                        <Loader2 className="h-3.5 w-3.5 animate-spin" />
                        <span>Joining...</span>
                      </>
                    ) : (
                      <span>Join</span>
                    )}
                  </button>
                </form>

                {/* Inline Status Feedback */}
                {message && (
                  <div
                    className={`mt-2 flex items-start gap-1.5 text-[11px] leading-tight animate-fadeIn ${
                      status === "success" ? "text-emerald-400" : "text-amber-400"
                    }`}
                  >
                    {status === "success" ? (
                      <CheckCircle2 className="h-3.5 w-3.5 shrink-0 mt-0.5 text-emerald-400" />
                    ) : (
                      <AlertCircle className="h-3.5 w-3.5 shrink-0 mt-0.5 text-amber-400" />
                    )}
                    <span>{message}</span>
                  </div>
                )}
              </div>
            </div>

            {/* Quick Links */}
            <div>
              <h4 className="text-sm font-bold text-white uppercase tracking-wider">
                Shop Categories
              </h4>
              <ul className="mt-4 space-y-2.5 text-sm text-slate-400">
                <li>
                  <Link href="/products?category=smartphones" className="hover:text-white transition-colors">
                    Smartphones
                  </Link>
                </li>
                <li>
                  <Link href="/products?category=laptops" className="hover:text-white transition-colors">
                    Laptops & PCs
                  </Link>
                </li>
                <li>
                  <Link href="/products?category=headphones" className="hover:text-white transition-colors">
                    Headphones & Audio
                  </Link>
                </li>
                <li>
                  <Link href="/products?category=smart-watches" className="hover:text-white transition-colors">
                    Smart Watches
                  </Link>
                </li>
                <li>
                  <Link href="/categories" className="hover:text-sky-400 transition-colors">
                    All Categories →
                  </Link>
                </li>
              </ul>
            </div>

            {/* Customer Care */}
            <div>
              <h4 className="text-sm font-bold text-white uppercase tracking-wider">
                Company & Help
              </h4>
              <ul className="mt-4 space-y-2.5 text-sm text-slate-400">
                <li>
                  <Link href="/about" className="hover:text-white transition-colors">
                    About Us
                  </Link>
                </li>
                <li>
                  <Link href="/contact" className="hover:text-white transition-colors">
                    Customer Support
                  </Link>
                </li>
                <li>
                  <Link href="/account" className="hover:text-white transition-colors">
                    My Account
                  </Link>
                </li>
                <li>
                  <Link href="/account/orders" className="hover:text-white transition-colors">
                    Order Tracking
                  </Link>
                </li>
                <li>
                  <Link href="/wishlist" className="hover:text-white transition-colors">
                    Saved Wishlist
                  </Link>
                </li>
              </ul>
            </div>

            {/* Contact Details */}
            <div>
              <h4 className="text-sm font-bold text-white uppercase tracking-wider">
                Contact & Hub
              </h4>
              <ul className="mt-4 space-y-3 text-sm text-slate-400">
                <li className="flex items-start gap-2.5">
                  <MapPin className="h-4 w-4 shrink-0 text-sky-400 mt-0.5" />
                  <span>ElectroMart Tech Hub, Cyber City, Gurugram, India</span>
                </li>
                <li className="flex items-center gap-2.5">
                  <Phone className="h-4 w-4 shrink-0 text-sky-400" />
                  <span>+91 1800-258-3600 (Toll Free)</span>
                </li>
                <li className="flex items-center gap-2.5">
                  <Mail className="h-4 w-4 shrink-0 text-sky-400" />
                  <span>support@electromart.com</span>
                </li>
              </ul>
            </div>
          </div>
        </Container>
      </div>

      {/* Bottom Bar */}
      <div className="border-t border-slate-800/80 py-6 text-center text-xs text-slate-500">
        <Container>
          <div className="flex flex-col sm:flex-row items-center justify-between gap-4">
            <p>
              © 2026 ElectroMart Inc. All rights reserved. Premium Electronics Marketplace.
            </p>
            <p className="text-[11px] text-slate-500">
              Verified 30-Point Inspection • Safe Packaging • Nationwide Fast Shipping
            </p>
          </div>
        </Container>
      </div>
    </footer>
  );
}
