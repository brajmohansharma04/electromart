"use client";

import React, { useState, useEffect } from "react";
import Link from "next/link";
import { Sparkles, ArrowRight, CheckCircle2, ShieldCheck, Zap } from "lucide-react";
import Container from "@/components/common/Container";
import ProductCard from "@/components/common/ProductCard";
import { products } from "@/data/products";
import { Product } from "@/types/product.types";
import { API_BASE_URL } from "@/config/api";

interface FeaturedProductsProps {
  initialProducts?: Product[];
}

export default function FeaturedProducts({ initialProducts }: FeaturedProductsProps) {
  const [activeTab, setActiveTab] = useState<"all" | "new" | "used">("all");
  const [featuredList, setFeaturedList] = useState<Product[]>(
    initialProducts && initialProducts.length > 0
      ? initialProducts
      : products.filter((p) => p.isFeatured)
  );

  useEffect(() => {
    let isMounted = true;
    fetch(`${API_BASE_URL}/api/products?isFeatured=true&limit=12`)
      .then((r) => r.json())
      .then((data) => {
        if (!isMounted) return;
        if (data.success && Array.isArray(data.data) && data.data.length > 0) {
          setFeaturedList(data.data);
        }
      })
      .catch(() => {});

    return () => {
      isMounted = false;
    };
  }, []);

  const filteredProducts = featuredList.filter((p) => {
    if (activeTab === "new") return p.productType === "new";
    if (activeTab === "used") return p.productType === "used";
    return true;
  });

  return (
    <section className="py-6 sm:py-10">
      <Container>
        {/* Header with Title and Filter Tabs */}
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-5 mb-8">
          <div>
            <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-blue-50 text-blue-700 border border-blue-200/80 text-xs font-bold uppercase tracking-wider mb-2">
              <Sparkles className="h-3 w-3 text-blue-600" />
              <span>Hand-Picked Tech</span>
            </div>
            <h2 className="text-2xl sm:text-3xl lg:text-4xl font-black tracking-tight text-slate-900">
              Featured Products
            </h2>
            <p className="mt-1 text-xs sm:text-sm text-slate-500 max-w-xl">
              High-demand smartphones, laptops, audio, and accessories with verified quality and instant dispatch.
            </p>
          </div>

          {/* Interactive Filter Tabs */}
          <div className="flex items-center gap-1.5 p-1 rounded-2xl bg-white border border-slate-200 self-start md:self-auto shadow-xs">
            <button
              type="button"
              onClick={() => setActiveTab("all")}
              className={`px-4 py-2 text-xs font-bold rounded-xl transition-all cursor-pointer ${
                activeTab === "all"
                  ? "bg-blue-600 text-white shadow-md shadow-blue-600/25"
                  : "text-slate-600 hover:text-slate-900 hover:bg-slate-50"
              }`}
            >
              All Featured ({featuredList.length})
            </button>
            <button
              type="button"
              onClick={() => setActiveTab("new")}
              className={`px-4 py-2 text-xs font-bold rounded-xl transition-all cursor-pointer ${
                activeTab === "new"
                  ? "bg-blue-600 text-white shadow-md shadow-blue-600/25"
                  : "text-slate-600 hover:text-slate-900 hover:bg-slate-50"
              }`}
            >
              Brand New
            </button>
            <button
              type="button"
              onClick={() => setActiveTab("used")}
              className={`px-4 py-2 text-xs font-bold rounded-xl transition-all cursor-pointer ${
                activeTab === "used"
                  ? "bg-blue-600 text-white shadow-md shadow-blue-600/25"
                  : "text-slate-600 hover:text-slate-900 hover:bg-slate-50"
              }`}
            >
              Pre-Owned (-50%)
            </button>
          </div>
        </div>

        {/* Product Cards Responsive Grid */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5 sm:gap-6">
          {filteredProducts.slice(0, 8).map((product) => (
            <ProductCard key={`featured-${product.id}`} product={product} />
          ))}
        </div>

        {/* View All CTA */}
        <div className="mt-10 text-center">
          <Link
            href="/products"
            className="group inline-flex items-center justify-center gap-2 rounded-2xl bg-white hover:bg-blue-50 text-slate-800 hover:text-blue-600 border border-slate-200 hover:border-blue-400 px-6 py-3.5 text-xs sm:text-sm font-bold shadow-xs hover:shadow-md transition-all duration-200 cursor-pointer"
          >
            <span>View All ({featuredList.length}+) Products in Store</span>
            <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-1" />
          </Link>
        </div>
      </Container>
    </section>
  );
}
