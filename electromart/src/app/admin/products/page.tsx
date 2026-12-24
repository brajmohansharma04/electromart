import React from "react";
import AdminProductsView from "@/components/admin/AdminProductsView";
import { products } from "@/data/products";

export const metadata = {
  title: "Admin Products – ElectroMart",
  description: "Manage electronics catalog, inventory, pricing, and certified pre-owned specifications.",
};

export default function AdminProductsPage() {
  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-xl sm:text-2xl font-extrabold text-coffee-brown tracking-tight">
          Product Catalog & Inventory
        </h2>
        <p className="text-xs sm:text-sm text-coffee-brown/60 mt-1">
          Add new devices, modify pricing, update stock levels, or remove obsolete listings.
        </p>
      </div>

      <AdminProductsView initialProducts={products} />
    </div>
  );
}
