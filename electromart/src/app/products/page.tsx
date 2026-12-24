import React, { Suspense } from "react";
import Container from "@/components/common/Container";
import Breadcrumbs from "@/components/common/Breadcrumbs";
import ProductListView from "@/components/products/ProductListView";
import { products } from "@/data/products";

export const metadata = {
  title: "All Products – ElectroMart",
  description: "Browse all new and certified refurbished electronics on ElectroMart.",
};

export default function AllProductsPage() {
  return (
    <div className="bg-[#f8fafc] min-h-screen py-6 sm:py-8">
      <Container>
        <div className="mb-4">
          <Breadcrumbs items={[{ label: "Shop", href: "/products" }, { label: "All Products" }]} />
        </div>

        <Suspense
          fallback={
            <div className="rounded-2xl bg-white border border-zinc-200 p-12 text-center text-xs text-slate-500 shadow-sm">
              <div className="inline-block h-8 w-8 animate-spin rounded-full border-2 border-sky-500 border-t-transparent mb-3" />
              <p className="font-semibold text-slate-700">Loading luxury electronics catalog...</p>
            </div>
          }
        >
          <ProductListView
            initialProducts={products}
            pageTitle="All Electronic Products & Gear"
            pageSubtitle="Explore our full collection of flagship smartphones, pro laptops, studio acoustics, and 30-point verified pre-owned electronics."
          />
        </Suspense>
      </Container>
    </div>
  );
}
