import React, { Suspense } from "react";
import Container from "@/components/common/Container";
import Breadcrumbs from "@/components/common/Breadcrumbs";
import ProductListView from "@/components/products/ProductListView";
import { products } from "@/data/products";

export const metadata = {
  title: "Brand New Electronics – ElectroMart",
  description: "Browse brand new, sealed-box electronics with full official manufacturer warranties.",
};

export default function NewProductsPage() {
  const newProducts = products.filter((p) => p.productType === "new");

  return (
    <div className="py-6 sm:py-8">
      <Container>
        <div className="mb-4">
          <Breadcrumbs
            items={[
              { label: "Products", href: "/products" },
              { label: "Brand New Items" },
            ]}
          />
        </div>

        <Suspense
          fallback={
            <div className="rounded-2xl bg-white border border-natural-beige p-12 text-center text-xs text-coffee-brown/70">
              Loading new arrivals...
            </div>
          }
        >
          <ProductListView
            initialProducts={newProducts}
            initialCondition="new"
            pageTitle="Brand New Electronics"
            pageSubtitle="Sealed-in-box authentic devices with full 1-to-2 year brand warranties."
          />
        </Suspense>
      </Container>
    </div>
  );
}
