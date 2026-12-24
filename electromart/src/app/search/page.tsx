import React, { Suspense } from "react";
import Container from "@/components/common/Container";
import Breadcrumbs from "@/components/common/Breadcrumbs";
import ProductListView from "@/components/products/ProductListView";
import { products } from "@/data/products";

export const metadata = {
  title: "Search Electronics – ElectroMart",
  description: "Search for new and used smartphones, laptops, audio gear, and accessories on ElectroMart.",
};

export default function SearchPage() {
  return (
    <div className="py-6 sm:py-8">
      <Container>
        <div className="mb-4">
          <Breadcrumbs
            items={[
              { label: "Products", href: "/products" },
              { label: "Search Store" },
            ]}
          />
        </div>

        <Suspense
          fallback={
            <div className="rounded-2xl bg-white border border-natural-beige p-12 text-center text-xs text-coffee-brown/70">
              Loading search engine...
            </div>
          }
        >
          <ProductListView
            initialProducts={products}
            pageTitle="Search Products"
            pageSubtitle="Find exactly what you need by entering product names, models, brands, or categories below."
          />
        </Suspense>
      </Container>
    </div>
  );
}
