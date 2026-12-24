"use client";

import React, { useState, useEffect } from "react";
import Link from "next/link";
import Image from "next/image";
import { ArrowRight, Cpu } from "lucide-react";
import { Category } from "@/types/category.types";
import { API_BASE_URL } from "@/config/api";

interface CategoriesGridProps {
  initialCategories: Category[];
}

export default function CategoriesGrid({ initialCategories }: CategoriesGridProps) {
  const [categoryList, setCategoryList] = useState<Category[]>(initialCategories);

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
        // Fallback to initial
      }
    }
    loadLiveCategories();
    return () => {
      isMounted = false;
    };
  }, []);

  return (
    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
      {categoryList.map((category) => (
        <Link
          key={category.id}
          href={`/products?category=${category.slug}`}
          className="group relative flex flex-col rounded-3xl bg-white border border-natural-beige overflow-hidden p-6 transition-all duration-300 hover:shadow-lg hover:border-olive-green/40 hover:-translate-y-1"
        >
          <div className="relative aspect-16/9 w-full rounded-2xl overflow-hidden bg-warm-ivory/50 mb-5 border border-natural-beige/60">
            {category.image ? (
              <Image
                src={category.image}
                alt={category.name}
                fill
                sizes="(max-width: 768px) 100vw, (max-width: 1200px) 50vw, 33vw"
                className="object-cover transition-transform duration-500 group-hover:scale-105"
              />
            ) : (
              <div className="flex h-full w-full items-center justify-center text-olive-green">
                <Cpu className="h-12 w-12" />
              </div>
            )}
            <div className="absolute top-3 right-3 rounded-lg bg-coffee-brown/85 px-2.5 py-1 text-[11px] font-bold text-warm-ivory backdrop-blur-xs">
              {category.itemCount} Items
            </div>
          </div>

          <h2 className="text-lg font-bold text-coffee-brown group-hover:text-olive-green transition-colors">
            {category.name}
          </h2>

          <p className="mt-1.5 text-xs text-coffee-brown/70 line-clamp-2 leading-relaxed flex-1">
            {category.description}
          </p>

          <div className="mt-4 pt-4 border-t border-natural-beige flex items-center justify-between text-xs font-bold text-olive-green group-hover:text-olive-dark">
            <span>Browse Products</span>
            <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-1" />
          </div>
        </Link>
      ))}
    </div>
  );
}
