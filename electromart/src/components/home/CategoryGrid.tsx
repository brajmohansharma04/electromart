"use client";

import React, { useState, useEffect } from "react";
import Link from "next/link";
import { ArrowRight, Sparkles } from "lucide-react";
import Container from "@/components/common/Container";
import CategoryCard from "@/components/common/CategoryCard";
import { categories as fallbackCategories } from "@/data/categories";
import { Category } from "@/types/category.types";
import { API_BASE_URL } from "@/config/api";

export default function CategoryGrid() {
  const [categoryList, setCategoryList] = useState<Category[]>(fallbackCategories);

  useEffect(() => {
    let isMounted = true;
    async function loadLiveCategories() {
      try {
        const res = await fetch(`${API_BASE_URL}/api/categories`);
        if (res.ok) {
          const json = await res.json();
          if (isMounted && json.success && Array.isArray(json.data) && json.data.length > 0) {
            setCategoryList(json.data);
          }
        }
      } catch {
        // Keep fallback categories
      }
    }
    loadLiveCategories();
    return () => {
      isMounted = false;
    };
  }, []);

  // Display top categories on the homepage
  const displayedCategories = categoryList.slice(0, 8);

  return (
    <section className="py-6 sm:py-10">
      <Container>
        {/* Section Header */}
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-6 sm:mb-8">
          <div>
            <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-blue-50 text-blue-700 border border-blue-200/80 text-xs font-bold uppercase tracking-wider mb-2">
              <Sparkles className="h-3 w-3 text-blue-600" />
              <span>Browse by Department</span>
            </div>
            <h2 className="text-2xl sm:text-3xl lg:text-4xl font-black tracking-tight text-slate-900">
              Shop by Categories
            </h2>
            <p className="mt-1 text-xs sm:text-sm text-slate-500 max-w-xl">
              Explore smartphones, laptops, studio headphones, smart watches, chargers, and tech accessories.
            </p>
          </div>

          <Link
            href="/categories"
            className="group inline-flex items-center gap-1.5 text-xs sm:text-sm font-bold text-blue-600 hover:text-blue-700 transition-colors self-start sm:self-auto cursor-pointer"
          >
            <span>View All Categories</span>
            <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-1" />
          </Link>
        </div>

        {/* Categories Responsive Grid */}
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-3.5 sm:gap-5">
          {displayedCategories.map((category) => (
            <CategoryCard key={category.id || category.slug} category={category} />
          ))}
        </div>
      </Container>
    </section>
  );
}
