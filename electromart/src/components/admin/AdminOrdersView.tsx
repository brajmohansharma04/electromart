"use client";

import React, { useState, useMemo, useEffect } from "react";
import Image from "next/image";
import { 
  Search, 
  Eye, 
  X,
  CheckCircle2,
  Clock,
  Truck,
  XCircle,
  Lock,
  ArrowRight,
  AlertCircle,
  Loader2
} from "lucide-react";
import { AdminOrder } from "@/types/admin.types";
import { OrderStatus } from "@/types/order.types";
import { formatCurrency } from "@/utils/formatCurrency";
import { useToast } from "@/components/common/Toast";
import { getAdminOrders, updateAdminOrderStatus } from "@/services/adminService";

interface AdminOrdersViewProps {
  initialOrders: AdminOrder[];
}

export default function AdminOrdersView({ initialOrders }: AdminOrdersViewProps) {
  const [orders, setOrders] = useState<AdminOrder[]>(initialOrders);
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedStatus, setSelectedStatus] = useState<string>("all");
  const [viewingOrder, setViewingOrder] = useState<AdminOrder | null>(null);

  const { showToast } = useToast();

  useEffect(() => {
    let isMounted = true;
    getAdminOrders()
      .then((res) => {
        if (!isMounted) return;
        if (res.success && Array.isArray(res.orders) && res.orders.length > 0) {
          setOrders(res.orders);
        }
      })
      .catch(() => {});
    return () => {
      isMounted = false;
    };
  }, []);

  const filteredOrders = useMemo(() => {
    return orders.filter((order) => {
      const matchSearch =
        order.orderNumber.toLowerCase().includes(searchQuery.toLowerCase()) ||
        order.customerName.toLowerCase().includes(searchQuery.toLowerCase()) ||
        order.customerEmail.toLowerCase().includes(searchQuery.toLowerCase());

      const matchStatus =
        selectedStatus === "all" || order.status === selectedStatus;

      return matchSearch && matchStatus;
    });
  }, [orders, searchQuery, selectedStatus]);

  const [isUpdating, setIsUpdating] = useState(false);

  const handleUpdateStatus = async (orderId: string, newStatus: OrderStatus) => {
    const targetOrder = orders.find((o) => o.id === orderId);
    if (!targetOrder) return;
    if (targetOrder.status === newStatus) return;

    const identifier = targetOrder.orderNumber || orderId;
    setIsUpdating(true);

    try {
      const res = await updateAdminOrderStatus(identifier, { orderStatus: newStatus });

      if (res.success) {
        const confirmedStatus = (res.order?.status || newStatus) as OrderStatus;
        setOrders((prev) =>
          prev.map((ord) => (ord.id === orderId ? { ...ord, status: confirmedStatus } : ord))
        );

        if (viewingOrder && viewingOrder.id === orderId) {
          setViewingOrder({ ...viewingOrder, status: confirmedStatus });
        }

        showToast("Order Status Updated", `Order #${identifier} updated to ${confirmedStatus}.`, "success");
      } else {
        // Enforce Rule 3: Show friendly error notification and do NOT update local state
        showToast("Status Update Rejected", res.message || "Invalid status transition.", "error");
      }
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : "Failed to update order status.";
      showToast("Error", msg, "error");
    } finally {
      setIsUpdating(false);
    }
  };

  const handleUpdatePaymentStatus = async (
    orderId: string,
    newPaymentStatus: "Paid" | "Pending" | "Failed" | "Refunded"
  ) => {
    const targetOrder = orders.find((o) => o.id === orderId);
    if (!targetOrder || targetOrder.paymentStatus === newPaymentStatus) return;

    const identifier = targetOrder.orderNumber || orderId;
    setIsUpdating(true);

    try {
      const res = await updateAdminOrderStatus(identifier, { paymentStatus: newPaymentStatus });
      if (res.success) {
        const confirmedPayStatus = (res.order?.paymentStatus || newPaymentStatus) as AdminOrder["paymentStatus"];
        setOrders((prev) =>
          prev.map((ord) => (ord.id === orderId ? { ...ord, paymentStatus: confirmedPayStatus } : ord))
        );
        if (viewingOrder && viewingOrder.id === orderId) {
          setViewingOrder({ ...viewingOrder, paymentStatus: confirmedPayStatus });
        }
        showToast("Payment Status Updated", `Order #${identifier} marked ${confirmedPayStatus}.`, "success");
      } else {
        showToast("Update Rejected", res.message || "Could not update payment status.", "error");
      }
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : "Failed to update payment status.";
      showToast("Error", msg, "error");
    } finally {
      setIsUpdating(false);
    }
  };

  const getPaymentBadge = (paymentStatus: AdminOrder["paymentStatus"]) => {
    switch (paymentStatus) {
      case "Paid":
        return "bg-olive-green/15 text-olive-green border-olive-green/30";
      case "Failed":
        return "bg-terracotta/15 text-terracotta border-terracotta/30";
      case "Refunded":
        return "bg-natural-beige text-coffee-brown border-natural-beige";
      default:
        return "bg-warm-ivory text-coffee-brown border-natural-beige";
    }
  };

  const getStatusBadge = (status: OrderStatus) => {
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
    <div className="space-y-6">
      {/* Search & Filter Bar */}
      <div className="rounded-3xl bg-white border border-natural-beige p-5 sm:p-6 shadow-xs flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex flex-wrap items-center gap-3 flex-1">
          <div className="relative min-w-[240px] sm:min-w-[300px]">
            <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-coffee-brown/40" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search by Order ID or customer name..."
              className="w-full rounded-2xl border border-natural-beige pl-10 pr-4 py-2 text-xs sm:text-sm text-coffee-brown bg-warm-ivory/30 focus:border-olive-green focus:bg-white focus:outline-none transition-colors"
            />
          </div>

          <select
            value={selectedStatus}
            onChange={(e) => setSelectedStatus(e.target.value)}
            className="rounded-2xl border border-natural-beige px-3.5 py-2 text-xs text-coffee-brown bg-warm-ivory/30 focus:border-olive-green focus:bg-white focus:outline-none transition-colors"
          >
            <option value="all">All Statuses</option>
            <option value="Processing">Processing</option>
            <option value="Shipped">Shipped</option>
            <option value="Delivered">Delivered</option>
            <option value="Cancelled">Cancelled</option>
          </select>
        </div>

        <div className="text-xs font-bold text-coffee-brown/70">
          Showing {filteredOrders.length} of {orders.length} orders
        </div>
      </div>

      {/* Orders Table */}
      <div className="rounded-3xl bg-white border border-natural-beige overflow-hidden shadow-xs">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs text-coffee-brown">
            <thead>
              <tr className="border-b border-natural-beige bg-warm-ivory/30 text-coffee-brown/60 uppercase font-bold text-[10px] tracking-wider">
                <th className="py-3.5 px-4">Order ID</th>
                <th className="py-3.5 px-4">Customer</th>
                <th className="py-3.5 px-4">Date</th>
                <th className="py-3.5 px-4">Items</th>
                <th className="py-3.5 px-4">Payment</th>
                <th className="py-3.5 px-4">Total</th>
                <th className="py-3.5 px-4">Status</th>
                <th className="py-3.5 px-4 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-natural-beige/40">
              {filteredOrders.length === 0 ? (
                <tr>
                  <td colSpan={8} className="py-12 text-center text-coffee-brown/60">
                    No orders matched your criteria.
                  </td>
                </tr>
              ) : (
                filteredOrders.map((ord) => (
                  <tr key={ord.id} className="hover:bg-warm-ivory/30 transition-colors">
                    <td className="py-3.5 px-4 font-mono font-bold text-olive-green">
                      {ord.orderNumber}
                    </td>

                    <td className="py-3.5 px-4">
                      <div className="font-semibold text-coffee-brown">
                        {ord.customerName}
                      </div>
                      <span className="text-[10px] text-coffee-brown/60">
                        {ord.customerEmail}
                      </span>
                    </td>

                    <td className="py-3.5 px-4 text-coffee-brown/70">
                      {ord.date}
                    </td>

                    <td className="py-3.5 px-4 font-medium">
                      {ord.items.reduce((acc, i) => acc + i.quantity, 0)} items
                    </td>

                    <td className="py-3.5 px-4">
                      <div className="font-semibold text-coffee-brown">
                        {ord.paymentMethod}
                      </div>
                      <div className="flex items-center gap-1.5 mt-0.5 flex-wrap">
                        <span
                          className={`inline-block px-2 py-0.5 rounded-full text-[9px] font-bold border uppercase ${getPaymentBadge(
                            ord.paymentStatus
                          )}`}
                        >
                          {ord.paymentStatus}
                        </span>
                        {(ord.transactionReference || ord.razorpayPaymentId) && (
                          <span className="font-mono text-[10px] text-coffee-brown/60">
                            {ord.transactionReference || ord.razorpayPaymentId}
                          </span>
                        )}
                      </div>
                    </td>

                    <td className="py-3.5 px-4 font-bold text-coffee-brown">
                      {formatCurrency(ord.totalAmount)}
                    </td>

                    <td className="py-3.5 px-4">
                      <span
                        className={`inline-block px-2.5 py-0.5 rounded-full text-[10px] font-bold border uppercase tracking-wider ${getStatusBadge(
                          ord.status
                        )}`}
                      >
                        {ord.status}
                      </span>
                    </td>

                    <td className="py-3.5 px-4 text-right">
                      <button
                        type="button"
                        onClick={() => setViewingOrder(ord)}
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl border border-natural-beige text-xs font-semibold text-coffee-brown hover:bg-olive-green hover:text-white transition-colors cursor-pointer"
                      >
                        <Eye className="h-3.5 w-3.5" />
                        <span>Manage</span>
                      </button>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* VIEW & MANAGE ORDER MODAL */}
      {viewingOrder && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-coffee-brown/60 backdrop-blur-xs animate-fadeIn">
          <div className="bg-white rounded-3xl border border-natural-beige p-6 sm:p-8 max-w-2xl w-full shadow-2xl relative max-h-[90vh] overflow-y-auto">
            <button
              type="button"
              onClick={() => setViewingOrder(null)}
              className="absolute top-5 right-5 p-1.5 rounded-xl text-coffee-brown/60 hover:text-coffee-brown hover:bg-warm-ivory"
            >
              <X className="h-5 w-5" />
            </button>

            {/* Modal Header */}
            <div className="pb-4 border-b border-natural-beige">
              <div className="flex flex-wrap items-center gap-3">
                <h3 className="text-lg font-extrabold text-coffee-brown">
                  Order Details: {viewingOrder.orderNumber}
                </h3>
                <span
                  className={`px-2.5 py-0.5 rounded-full text-[10px] font-bold border uppercase tracking-wider ${getStatusBadge(
                    viewingOrder.status
                  )}`}
                >
                  {viewingOrder.status}
                </span>
              </div>
              <p className="text-xs text-coffee-brown/60 mt-1">
                Placed on {viewingOrder.date} • {viewingOrder.paymentMethod} ({viewingOrder.paymentStatus})
              </p>
              {(viewingOrder.transactionReference || viewingOrder.razorpayPaymentId || viewingOrder.razorpayOrderId) && (
                <p className="text-[11px] font-mono text-olive-green mt-1">
                  Transaction Ref: {viewingOrder.transactionReference || viewingOrder.razorpayPaymentId}
                  {viewingOrder.razorpayOrderId ? ` • Razorpay Order: ${viewingOrder.razorpayOrderId}` : ""}
                </p>
              )}
            </div>

            {/* COD Payment Collection Controls (Admin Only) */}
            {(viewingOrder.paymentProvider === "cod" ||
              viewingOrder.paymentMethod.toLowerCase().includes("cash")) && (
              <div className="mt-4 p-3.5 rounded-2xl bg-white border border-natural-beige flex flex-wrap items-center justify-between gap-2 text-xs">
                <div>
                  <span className="font-bold text-coffee-brown block">Cash on Delivery Collection</span>
                  <span className="text-[11px] text-coffee-brown/65">
                    Mark COD payment collected only after cash/UPI collection at delivery.
                  </span>
                </div>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    disabled={isUpdating || viewingOrder.paymentStatus === "Paid"}
                    onClick={() => handleUpdatePaymentStatus(viewingOrder.id, "Paid")}
                    className="px-3 py-1.5 rounded-xl bg-olive-green text-pure-white font-bold text-[11px] hover:bg-olive-dark disabled:opacity-50 cursor-pointer"
                  >
                    Mark COD Paid
                  </button>
                  <button
                    type="button"
                    disabled={isUpdating || viewingOrder.paymentStatus === "Pending"}
                    onClick={() => handleUpdatePaymentStatus(viewingOrder.id, "Pending")}
                    className="px-3 py-1.5 rounded-xl border border-natural-beige text-coffee-brown font-semibold text-[11px] hover:bg-warm-ivory disabled:opacity-50 cursor-pointer"
                  >
                    Mark Pending
                  </button>
                </div>
              </div>
            )}

            {/* Order Status Progression & Enforcement Bar */}
            <div className="my-5 p-4 sm:p-5 rounded-2xl bg-warm-ivory/60 border border-natural-beige text-xs space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2 border-b border-natural-beige/70 pb-3">
                <div>
                  <span className="font-extrabold text-coffee-brown text-sm block">
                    Order Status Progression
                  </span>
                  <p className="text-[11px] text-coffee-brown/70 mt-0.5">
                    Forward-only lifecycle: Processing → Shipped → Delivered. Backward changes are strictly blocked.
                  </p>
                </div>

                {/* Status Dropdown with Disabled Ineligible / Backward Options */}
                <div className="flex items-center gap-2">
                  <label htmlFor="order-status-select" className="text-xs font-bold text-coffee-brown">
                    Status:
                  </label>
                  <select
                    id="order-status-select"
                    value={viewingOrder.status}
                    onChange={(e) => handleUpdateStatus(viewingOrder.id, e.target.value as OrderStatus)}
                    disabled={isUpdating || viewingOrder.status === "Delivered" || viewingOrder.status === "Cancelled"}
                    className="rounded-xl border border-natural-beige bg-white px-3 py-1.5 text-xs font-bold text-coffee-brown focus:border-olive-green focus:outline-none disabled:opacity-60 disabled:cursor-not-allowed"
                  >
                    <option
                      value="Processing"
                      disabled={viewingOrder.status !== "Processing"}
                    >
                      Processing {viewingOrder.status !== "Processing" ? "(Locked - Backward)" : "(Current)"}
                    </option>

                    <option
                      value="Shipped"
                      disabled={
                        viewingOrder.status === "Delivered" ||
                        viewingOrder.status === "Cancelled" ||
                        viewingOrder.status === "Shipped"
                      }
                    >
                      Shipped {viewingOrder.status === "Shipped" ? "(Current)" : (viewingOrder.status === "Processing" ? "(Next Step)" : "(Locked - Backward)")}
                    </option>

                    <option
                      value="Delivered"
                      disabled={
                        viewingOrder.status === "Processing" ||
                        viewingOrder.status === "Cancelled" ||
                        viewingOrder.status === "Delivered"
                      }
                    >
                      Delivered {viewingOrder.status === "Delivered" ? "(Final / Completed)" : (viewingOrder.status === "Shipped" ? "(Next Step)" : "(Locked - Ship First)")}
                    </option>

                    <option
                      value="Cancelled"
                      disabled={
                        viewingOrder.status === "Shipped" ||
                        viewingOrder.status === "Delivered" ||
                        viewingOrder.status === "Cancelled"
                      }
                    >
                      Cancelled {viewingOrder.status === "Cancelled" ? "(Cancelled)" : (viewingOrder.status === "Processing" ? "(Cancel Order)" : "(Locked - Already Shipped)")}
                    </option>
                  </select>
                </div>
              </div>

              {/* Informational Banners for Terminal / In-Progress States */}
              {viewingOrder.status === "Delivered" && (
                <div className="p-3 rounded-xl bg-olive-green/10 border border-olive-green/30 flex items-center gap-2 text-olive-green">
                  <CheckCircle2 className="h-4 w-4 shrink-0" />
                  <span className="font-bold text-xs">
                    Order Delivered & Completed: This order has reached its final destination. Its status is finalized and cannot be reversed.
                  </span>
                </div>
              )}

              {viewingOrder.status === "Cancelled" && (
                <div className="p-3 rounded-xl bg-terracotta/10 border border-terracotta/30 flex items-center gap-2 text-terracotta">
                  <XCircle className="h-4 w-4 shrink-0" />
                  <span className="font-bold text-xs">
                    Order Cancelled: Inventory has been restored. This order is closed and cannot be reactivated.
                  </span>
                </div>
              )}

              {viewingOrder.status === "Shipped" && (
                <div className="p-3 rounded-xl bg-sage-green/20 border border-sage-green/40 flex items-center gap-2 text-coffee-brown">
                  <Truck className="h-4 w-4 shrink-0 text-olive-green" />
                  <span className="text-xs">
                    <strong>Order in Transit:</strong> Cannot be moved backward to Processing or cancelled. Next valid step is <strong>Delivered</strong> upon delivery confirmation.
                  </span>
                </div>
              )}

              {viewingOrder.status === "Processing" && (
                <div className="p-3 rounded-xl bg-natural-beige/40 border border-natural-beige flex items-center gap-2 text-coffee-brown">
                  <Clock className="h-4 w-4 shrink-0 text-coffee-brown/70" />
                  <span className="text-xs">
                    <strong>Order Pending Dispatch:</strong> Advance to <strong>Shipped</strong> once handed to carrier, or cancel if requested.
                  </span>
                </div>
              )}

              {/* Progression Action Buttons */}
              <div className="flex flex-wrap items-center gap-2 pt-1">
                <span className="text-[11px] font-bold text-coffee-brown/70 mr-1">
                  Quick Actions:
                </span>

                {/* Mark as Shipped Button */}
                <button
                  type="button"
                  onClick={() => handleUpdateStatus(viewingOrder.id, "Shipped")}
                  disabled={isUpdating || viewingOrder.status !== "Processing"}
                  title={
                    viewingOrder.status === "Processing"
                      ? "Advance order to Shipped"
                      : viewingOrder.status === "Shipped"
                      ? "Order is already Shipped"
                      : "Cannot move backward or reactivate"
                  }
                  className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-bold transition-all ${
                    viewingOrder.status === "Processing"
                      ? "bg-sage-green text-coffee-brown hover:bg-sage-green/80 shadow-xs cursor-pointer"
                      : "bg-natural-beige/40 text-coffee-brown/40 border border-natural-beige/60 cursor-not-allowed opacity-60"
                  }`}
                >
                  <Truck className="h-3.5 w-3.5" />
                  <span>Mark as Shipped</span>
                </button>

                {/* Mark as Delivered Button */}
                <button
                  type="button"
                  onClick={() => handleUpdateStatus(viewingOrder.id, "Delivered")}
                  disabled={isUpdating || viewingOrder.status !== "Shipped"}
                  title={
                    viewingOrder.status === "Shipped"
                      ? "Complete order delivery"
                      : viewingOrder.status === "Delivered"
                      ? "Order already Delivered"
                      : "Cannot skip stages (must ship first)"
                  }
                  className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-bold transition-all ${
                    viewingOrder.status === "Shipped"
                      ? "bg-olive-green text-pure-white hover:bg-olive-dark shadow-xs cursor-pointer"
                      : "bg-natural-beige/40 text-coffee-brown/40 border border-natural-beige/60 cursor-not-allowed opacity-60"
                  }`}
                >
                  <CheckCircle2 className="h-3.5 w-3.5" />
                  <span>Mark as Delivered</span>
                </button>

                {/* Cancel Order Button */}
                <button
                  type="button"
                  onClick={() => handleUpdateStatus(viewingOrder.id, "Cancelled")}
                  disabled={isUpdating || viewingOrder.status !== "Processing"}
                  title={
                    viewingOrder.status === "Processing"
                      ? "Cancel pending order and restore stock"
                      : "Only un-shipped processing orders can be cancelled"
                  }
                  className={`inline-flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-bold transition-all ${
                    viewingOrder.status === "Processing"
                      ? "bg-terracotta/10 text-terracotta border border-terracotta/30 hover:bg-terracotta hover:text-white cursor-pointer"
                      : "bg-natural-beige/40 text-coffee-brown/40 border border-natural-beige/60 cursor-not-allowed opacity-60"
                  }`}
                >
                  <XCircle className="h-3.5 w-3.5" />
                  <span>Cancel Order</span>
                </button>

                {isUpdating && (
                  <span className="inline-flex items-center gap-1.5 text-xs text-olive-green font-semibold ml-2">
                    <Loader2 className="h-3.5 w-3.5 animate-spin" />
                    <span>Updating...</span>
                  </span>
                )}
              </div>
            </div>

            {/* Customer & Shipping Summary */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs mb-5">
              <div className="p-4 rounded-2xl bg-white border border-natural-beige">
                <span className="text-[10px] font-bold uppercase tracking-wider text-coffee-brown/60 block mb-1">
                  Customer Contact
                </span>
                <p className="font-bold text-coffee-brown text-sm">
                  {viewingOrder.customerName}
                </p>
                <p className="text-coffee-brown/70">{viewingOrder.customerEmail}</p>
                <p className="text-coffee-brown/70">{viewingOrder.customerPhone}</p>
              </div>

              <div className="p-4 rounded-2xl bg-white border border-natural-beige">
                <span className="text-[10px] font-bold uppercase tracking-wider text-coffee-brown/60 block mb-1">
                  Delivery Destination
                </span>
                <p className="font-semibold text-coffee-brown">
                  {viewingOrder.shippingAddress.street}
                </p>
                <p className="text-coffee-brown/70">
                  {viewingOrder.shippingAddress.city}, {viewingOrder.shippingAddress.state} – {viewingOrder.shippingAddress.pinCode}
                </p>
              </div>
            </div>

            {/* Items */}
            <div className="space-y-3 pb-4 border-b border-natural-beige">
              <h4 className="text-xs font-bold uppercase tracking-wider text-coffee-brown/70">
                Order Items ({viewingOrder.items.length})
              </h4>
              <div className="divide-y divide-natural-beige/40">
                {viewingOrder.items.map((item, idx) => (
                  <div key={idx} className="py-2.5 flex items-center justify-between text-xs">
                    <div className="flex items-center gap-3">
                      {item.image && (
                        <div className="relative h-10 w-10 rounded-lg overflow-hidden bg-warm-ivory/60 border border-natural-beige/60">
                          <Image
                            src={item.image}
                            alt={item.name}
                            fill
                            sizes="40px"
                            className="object-cover"
                          />
                        </div>
                      )}
                      <div>
                        <p className="font-semibold text-coffee-brown">
                          {item.name}
                        </p>
                        <span className="text-[10px] text-coffee-brown/60">
                          Qty: {item.quantity} • {item.condition || "Standard"}
                        </span>
                      </div>
                    </div>
                    <span className="font-bold text-coffee-brown">
                      {formatCurrency(item.price * item.quantity)}
                    </span>
                  </div>
                ))}
              </div>
            </div>

            {/* Total */}
            <div className="pt-3 flex justify-between items-baseline text-sm">
              <span className="font-bold text-coffee-brown">Total Order Value</span>
              <span className="text-lg font-extrabold text-olive-green">
                {formatCurrency(viewingOrder.totalAmount)}
              </span>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
