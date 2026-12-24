import React from "react";
import AdminCustomersView from "@/components/admin/AdminCustomersView";
import { sampleAdminCustomers } from "@/data/admin";

export const metadata = {
  title: "Admin Customers – ElectroMart",
  description: "View customer profiles, purchase histories, and contact information.",
};

export default function AdminCustomersPage() {
  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-xl sm:text-2xl font-extrabold text-coffee-brown tracking-tight">
          Customer Directory & Profiles
        </h2>
        <p className="text-xs sm:text-sm text-coffee-brown/60 mt-1">
          Explore registered buyer profiles, lifetime order totals, and geographic distributions.
        </p>
      </div>

      <AdminCustomersView initialCustomers={sampleAdminCustomers} />
    </div>
  );
}
