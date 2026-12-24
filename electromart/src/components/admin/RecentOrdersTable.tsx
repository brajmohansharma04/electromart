import React from "react";
import Link from "next/link";
import { AdminOrder } from "@/types/admin.types";
import { formatCurrency } from "@/utils/formatCurrency";
import { ArrowRight, ShoppingBag } from "lucide-react";

interface RecentOrdersTableProps {
  orders: AdminOrder[];
}

export default function RecentOrdersTable({ orders }: RecentOrdersTableProps) {
  const getStatusBadge = (status: string) => {
    switch (status) {
      case "Delivered":
        return "bg-olive-green/15 text-olive-green border-olive-green/30";
      case "Shipped":
        return "bg-sage-green/20 text-coffee-brown border-sage-green/40";
      case "Processing":
        return "bg-terracotta/15 text-terracotta border-terracotta/30";
      case "Cancelled":
        return "bg-gray-200 text-gray-700 border-gray-300";
      default:
        return "bg-natural-beige text-coffee-brown border-natural-beige";
    }
  };

  return (
    <div className="rounded-3xl bg-white border border-natural-beige p-6 sm:p-7 shadow-xs">
      <div className="flex items-center justify-between pb-5 border-b border-natural-beige/70">
        <div className="flex items-center gap-2">
          <ShoppingBag className="h-5 w-5 text-olive-green" />
          <div>
            <h3 className="text-base font-bold text-coffee-brown">
              Recent Customer Orders
            </h3>
            <p className="text-xs text-coffee-brown/60">
              Latest transactions placed across web storefront
            </p>
          </div>
        </div>

        <Link
          href="/admin/orders"
          className="inline-flex items-center gap-1 text-xs font-bold text-olive-green hover:underline"
        >
          <span>View All Orders</span>
          <ArrowRight className="h-3.5 w-3.5" />
        </Link>
      </div>

      <div className="overflow-x-auto mt-4">
        <table className="w-full text-left text-xs text-coffee-brown">
          <thead>
            <tr className="border-b border-natural-beige text-coffee-brown/60 uppercase font-bold text-[10px] tracking-wider">
              <th className="py-3 px-3">Order ID</th>
              <th className="py-3 px-3">Customer</th>
              <th className="py-3 px-3">Date</th>
              <th className="py-3 px-3">Payment</th>
              <th className="py-3 px-3">Amount</th>
              <th className="py-3 px-3 text-right">Status</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-natural-beige/40">
            {orders.length === 0 ? (
              <tr>
                <td colSpan={6} className="py-8 text-center text-coffee-brown/60 italic">
                  No customer orders found in database yet.
                </td>
              </tr>
            ) : (
              orders.slice(0, 5).map((order) => (
                <tr key={order.id} className="hover:bg-warm-ivory/40 transition-colors">
                  <td className="py-3 px-3 font-mono font-bold text-olive-green">
                    {order.orderNumber}
                  </td>
                  <td className="py-3 px-3 font-medium">
                    {order.customerName}
                  </td>
                  <td className="py-3 px-3 text-coffee-brown/60">
                    {order.date}
                  </td>
                  <td className="py-3 px-3 text-coffee-brown/70">
                    {order.paymentMethod}
                  </td>
                  <td className="py-3 px-3 font-bold text-coffee-brown">
                    {formatCurrency(order.totalAmount)}
                  </td>
                  <td className="py-3 px-3 text-right">
                    <span
                      className={`inline-block px-2.5 py-0.5 rounded-full text-[10px] font-bold border uppercase tracking-wider ${getStatusBadge(
                        order.status
                      )}`}
                    >
                      {order.status}
                    </span>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
