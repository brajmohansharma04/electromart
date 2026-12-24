import React from "react";
import Container from "@/components/common/Container";
import Breadcrumbs from "@/components/common/Breadcrumbs";
import CategoriesGrid from "@/components/categories/CategoriesGrid";
import { categories } from "@/data/categories";

export const metadata = {
  title: "Browse Categories – ElectroMart",
  description: "Explore smartphones, laptops, audio gear, smartwatches, gaming gear, and tech accessories.",
};

export default function CategoriesPage() {
  return (
    <div className="py-6 sm:py-8">
      <Container>
        <div className="mb-6">
          <Breadcrumbs items={[{ label: "Categories" }]} />
        </div>

        <div className="mb-8 max-w-2xl">
          <h1 className="text-2xl sm:text-4xl font-extrabold tracking-tight text-coffee-brown">
            Explore Categories
          </h1>
          <p className="mt-2 text-xs sm:text-sm text-coffee-brown/70 leading-relaxed">
            Choose from our curated collection of consumer tech essentials. All categories feature both brand-new and certified refurbished options.
          </p>
        </div>

        {/* Categories Grid */}
        <CategoriesGrid initialCategories={categories} />
      </Container>
    </div>
  );
}
