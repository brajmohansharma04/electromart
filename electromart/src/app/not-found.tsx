import React from "react";
import Link from "next/link";
import { 
  Home, 
  ShoppingBag, 
  Search, 
  HelpCircle, 
  ShieldCheck 
} from "lucide-react";
import Container from "@/components/common/Container";

export const metadata = {
  title: "404 Page Not Found – ElectroMart",
  description: "The page you are looking for does not exist or has been relocated.",
};

export default function NotFound() {
  return (
    <div className="py-12 sm:py-20 animate-fadeIn">
      <Container>
        <div className="max-w-2xl mx-auto text-center">
          {/* 404 Visual Pill */}
          <div className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full bg-natural-beige/60 border border-natural-beige text-xs font-bold text-coffee-brown uppercase tracking-wider mb-6">
            <span className="h-2 w-2 rounded-full bg-terracotta animate-pulse" />
            <span>Error 404</span>
          </div>

          <h1 className="text-4xl sm:text-5xl lg:text-6xl font-black text-coffee-brown tracking-tight">
            Device Lost in Transit
          </h1>

          <p className="mt-4 text-xs sm:text-sm text-coffee-brown/75 max-w-md mx-auto leading-relaxed">
            The page, category, or listing you requested could not be located in our catalog index. It may have been relocated or is no longer listed.
          </p>

          {/* Quick Action Navigation */}
          <div className="mt-8 flex flex-wrap justify-center gap-3">
            <Link
              href="/"
              className="inline-flex items-center gap-2 rounded-2xl bg-olive-green hover:bg-olive-dark text-pure-white px-6 py-3.5 font-bold text-xs sm:text-sm shadow-sm transition-all hover:shadow-md"
            >
              <Home className="h-4 w-4" />
              <span>Return to Homepage</span>
            </Link>

            <Link
              href="/products"
              className="inline-flex items-center gap-2 rounded-2xl bg-white border border-natural-beige hover:bg-warm-ivory text-coffee-brown px-6 py-3.5 font-bold text-xs sm:text-sm shadow-xs transition-colors"
            >
              <ShoppingBag className="h-4 w-4 text-olive-green" />
              <span>Browse All Products</span>
            </Link>
          </div>

          {/* Helpful Navigation Cards */}
          <div className="mt-12 pt-8 border-t border-natural-beige grid grid-cols-1 sm:grid-cols-3 gap-4 text-left">
            <Link
              href="/used-products"
              className="rounded-2xl bg-white border border-natural-beige p-4 hover:border-olive-green transition-colors group shadow-2xs"
            >
              <div className="flex items-center gap-2 text-olive-green font-bold text-xs">
                <ShieldCheck className="h-4 w-4" />
                <span>Pre-Owned Tech</span>
              </div>
              <p className="mt-1 text-[11px] text-coffee-brown/70 leading-normal">
                Explore 30-point verified refurbished smartphones & laptops.
              </p>
            </Link>

            <Link
              href="/search"
              className="rounded-2xl bg-white border border-natural-beige p-4 hover:border-olive-green transition-colors group shadow-2xs"
            >
              <div className="flex items-center gap-2 text-olive-green font-bold text-xs">
                <Search className="h-4 w-4" />
                <span>Search Catalog</span>
              </div>
              <p className="mt-1 text-[11px] text-coffee-brown/70 leading-normal">
                Search devices by brand, category, or specs.
              </p>
            </Link>

            <Link
              href="/contact"
              className="rounded-2xl bg-white border border-natural-beige p-4 hover:border-olive-green transition-colors group shadow-2xs"
            >
              <div className="flex items-center gap-2 text-olive-green font-bold text-xs">
                <HelpCircle className="h-4 w-4" />
                <span>Need Assistance?</span>
              </div>
              <p className="mt-1 text-[11px] text-coffee-brown/70 leading-normal">
                Reach out to our customer care desk.
              </p>
            </Link>
          </div>
        </div>
      </Container>
    </div>
  );
}
