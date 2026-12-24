import React from "react";
import AdminOrdersView from "@/components/admin/AdminOrdersView";
import { sampleAdminOrders } from "@/data/admin";

export const metadata = {
  title: "Admin Orders – ElectroMart",
  description: "Review, manage, track, and update fulfillment statuses for customer orders.",
};

export default function AdminOrdersPage() {
  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-xl sm:text-2xl font-extrabold text-coffee-brown tracking-tight">
          Customer Orders Fulfillment
        </h2>
        <p className="text-xs sm:text-sm text-coffee-brown/60 mt-1">
          Inspect order line items, verify shipping destinations, and update status in real-time.
        </p>
      </div>

      <AdminOrdersView initialOrders={sampleAdminOrders} />
    </div>
  );
}
