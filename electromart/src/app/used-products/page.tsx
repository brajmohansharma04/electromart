import React, { Suspense } from "react";
import { ShieldCheck, BatteryCharging, RotateCcw, Check } from "lucide-react";
import Container from "@/components/common/Container";
import Breadcrumbs from "@/components/common/Breadcrumbs";
import ProductListView from "@/components/products/ProductListView";
import { products } from "@/data/products";

export const metadata = {
  title: "Certified Pre-Owned & Refurbished Electronics – ElectroMart",
  description: "Save up to 50% on certified pre-owned devices with 30-point diagnostics, 6-month warranty, and verified battery health.",
};

export default function UsedProductsPage() {
  const usedProducts = products.filter((p) => p.productType === "used");

  return (
    <div className="py-6 sm:py-8">
      <Container>
        <div className="mb-4">
          <Breadcrumbs
            items={[
              { label: "Products", href: "/products" },
              { label: "Certified Pre-Owned" },
            ]}
          />
        </div>

        {/* Informative Inspection Banner */}
        <div className="rounded-3xl bg-coffee-brown text-warm-ivory p-6 sm:p-8 border border-coffee-light mb-8 shadow-sm">
          <div className="max-w-2xl">
            <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-olive-green text-pure-white text-xs font-bold uppercase tracking-wider mb-3">
              <ShieldCheck className="h-3.5 w-3.5" />
              <span>Certified Re-Commerce Standards</span>
            </span>
            <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-warm-ivory">
              Pre-Owned Electronics, Guaranteed.
            </h1>
            <p className="mt-2 text-xs sm:text-sm text-warm-ivory/80 leading-relaxed">
              Every device listed below is rigorously vetted by certified hardware engineers. Zero counterfeit components, verified minimum 85% battery health, and covered by our 6-month store warranty.
            </p>

            <div className="mt-4 pt-4 border-t border-coffee-light flex flex-wrap gap-4 text-xs font-medium text-warm-ivory/90">
              <div className="flex items-center gap-1.5">
                <Check className="h-4 w-4 text-sage-green" />
                <span>Like New & Excellent cosmetics only</span>
              </div>
              <div className="flex items-center gap-1.5">
                <BatteryCharging className="h-4 w-4 text-sage-green" />
                <span>Peak battery capacity testing</span>
              </div>
              <div className="flex items-center gap-1.5">
                <RotateCcw className="h-4 w-4 text-terracotta" />
                <span>7-Day risk-free trial replacement</span>
              </div>
            </div>
          </div>
        </div>

        <Suspense
          fallback={
            <div className="rounded-2xl bg-white border border-natural-beige p-12 text-center text-xs text-coffee-brown/70">
              Loading verified pre-owned catalog...
            </div>
          }
        >
          <ProductListView
            initialProducts={usedProducts}
            initialCondition="used"
            pageTitle="Pre-Owned & Refurbished Devices"
            pageSubtitle="Explore certified smartphones, laptops, smartwatches, and tablets inspected for flawless daily performance."
          />
        </Suspense>
      </Container>
    </div>
  );
}
