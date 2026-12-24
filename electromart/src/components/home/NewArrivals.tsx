"use client";

import React, { useState, useEffect } from "react";
import Link from "next/link";
import { Sparkles, ArrowRight } from "lucide-react";
import Container from "@/components/common/Container";
import ProductCard from "@/components/common/ProductCard";
import { products } from "@/data/products";
import { Product } from "@/types/product.types";
import { API_BASE_URL } from "@/config/api";

interface NewArrivalsProps {
  initialProducts?: Product[];
}

export default function NewArrivals({ initialProducts }: NewArrivalsProps) {
  const [newArrivals, setNewArrivals] = useState<Product[]>(
    initialProducts && initialProducts.length > 0
      ? initialProducts
      : products.filter((p) => p.isNewArrival)
  );

  useEffect(() => {
    let isMounted = true;
    fetch(`${API_BASE_URL}/api/products?isNewArrival=true&limit=8`)
      .then((r) => r.json())
      .then((data) => {
        if (!isMounted) return;
        if (data.success && Array.isArray(data.data) && data.data.length > 0) {
          setNewArrivals(data.data);
        }
      })
      .catch(() => {});

    return () => {
      isMounted = false;
    };
  }, []);

  return (
    <section className="py-6 sm:py-10">
      <Container>
        {/* Section Header */}
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-6 sm:mb-8">
          <div>
            <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-blue-50 text-blue-700 border border-blue-200/80 text-xs font-bold uppercase tracking-wider mb-2">
              <Sparkles className="h-3 w-3 text-blue-600" />
              <span>Fresh Inventory Drop</span>
            </div>
            <h2 className="text-2xl sm:text-3xl lg:text-4xl font-black tracking-tight text-slate-900">
              New Arrivals
            </h2>
            <p className="mt-1 text-xs sm:text-sm text-slate-500 max-w-xl">
              Freshly unpacked gadgets, latest smartphone releases, and next-gen audio gear.
            </p>
          </div>

          <Link
            href="/new-products"
            className="group inline-flex items-center gap-1.5 text-xs sm:text-sm font-bold text-blue-600 hover:text-blue-700 transition-colors self-start sm:self-auto cursor-pointer"
          >
            <span>View All New Arrivals</span>
            <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-1" />
          </Link>
        </div>

        {/* Product Grid */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5 sm:gap-6">
          {newArrivals.slice(0, 8).map((product) => (
            <ProductCard key={`new-arrival-${product.id}`} product={product} />
          ))}
        </div>
      </Container>
    </section>
  );
}
