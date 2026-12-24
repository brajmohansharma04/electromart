"use client";

import React, { useState, useEffect } from "react";
import Link from "next/link";
import Image from "next/image";
import { 
  Package, 
  ChevronDown, 
  ChevronUp, 
  Truck, 
  Clock, 
  CheckCircle2, 
  FileText, 
  Repeat, 
  ShoppingBag,
  MapPin,
  CreditCard,
  XCircle,
  Receipt,
  AlertTriangle,
  Loader2,
  X
} from "lucide-react";
import { Order } from "@/types/order.types";
import { Product, ProductCondition } from "@/types/product.types";
import { formatCurrency } from "@/utils/formatCurrency";
import { useStore } from "@/providers/StoreProvider";
import { products } from "@/data/products";
import { useToast } from "@/components/common/Toast";
import Badge from "@/components/common/Badge";
import { cancelOrder } from "@/services/orderService";

interface OrderCardProps {
  order: Order;
  onOrderCancelled?: (orderNumber: string, updatedOrder?: Order) => void;
}

export default function OrderCard({ order, onOrderCancelled }: OrderCardProps) {
  const [expanded, setExpanded] = useState(false);
  
  // Resilient status fallback from order.status or order.orderStatus
  const initialStatus = (order.status || (order as unknown as Record<string, unknown>).orderStatus || "Processing") as Order["status"] | string;
  const [currentStatus, setCurrentStatus] = useState<Order["status"] | string>(initialStatus);
  const [isCancelModalOpen, setIsCancelModalOpen] = useState(false);
  const [isCancelling, setIsCancelling] = useState(false);
  
  const { addToCart } = useStore();
  const { showToast } = useToast();

  // Sync internal status if parent order prop updates
  useEffect(() => {
    const parentStatus = (order.status || (order as unknown as Record<string, unknown>).orderStatus || "Processing") as Order["status"] | string;
    const timerId = setTimeout(() => {
      setCurrentStatus(parentStatus);
    }, 0);
    return () => clearTimeout(timerId);
  }, [order]);

  // Handle ESC key to close modal
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape" && isCancelModalOpen && !isCancelling) {
        setIsCancelModalOpen(false);
      }
    };
    if (isCancelModalOpen) {
      window.addEventListener("keydown", handleKeyDown);
    }
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [isCancelModalOpen, isCancelling]);

  // Status normalization (case-insensitive & whitespace-trimmed)
  const normalizedStatus = String(currentStatus || "").trim().toLowerCase();

  // Rule 3 & 4: Only orders in Processing status are actively cancellable
  const isEligibleForCancellation = normalizedStatus === "processing";

  // Tooltip explanation for why cancellation is disabled on ineligible orders
  const getCancellationUnavailableReason = (status: string) => {
    switch (status) {
      case "delivered":
        return "Order has already been delivered. Cancellation is unavailable.";
      case "shipped":
        return "Order is in transit. Shipped orders cannot be cancelled directly.";
      case "cancelled":
        return "This order has already been cancelled.";
      case "confirmed":
        return "Order has been confirmed and is being packed. Cannot cancel directly.";
      default:
        return "Only orders currently in Processing status can be cancelled.";
    }
  };

  const handleBuyAgain = () => {
    order.items.forEach((item) => {
      const fullProd = products.find((p) => p.id === item.productId);
      if (fullProd) {
        addToCart(fullProd, item.quantity);
      } else {
        const itemProd: Product = {
          id: item.productId,
          name: item.name,
          slug: item.slug || item.productId,
          description: item.name,
          price: item.price,
          originalPrice: item.price,
          stock: 10,
          category: "general",
          brand: "ElectroMart",
          rating: 4.8,
          reviewCount: 1,
          isFeatured: false,
          productType: (item.condition === "Brand New" ? "new" : "used") as "new" | "used",
          condition: (item.condition as ProductCondition) || "Brand New",
          images: item.image ? [item.image] : [],
          specifications: {},
        };
        addToCart(itemProd, item.quantity);
      }
    });
    showToast("Items Added to Cart", `Re-ordered items from ${order.orderNumber}.`, "success");
  };

  const handleConfirmCancel = async () => {
    if (isCancelling) return;
    setIsCancelling(true);

    try {
      const res = await cancelOrder(order.orderNumber);
      if (res.success) {
        setCurrentStatus("Cancelled");
        setIsCancelModalOpen(false);
        showToast(
          "Order Cancelled",
          `Order #${order.orderNumber} has been successfully cancelled and stock restored.`,
          "success"
        );
        if (onOrderCancelled) {
          onOrderCancelled(order.orderNumber, res.order);
        }
      } else {
        showToast("Cancellation Failed", res.message || "Unable to cancel order.", "error");
      }
    } catch {
      showToast("Error", "An unexpected error occurred while cancelling your order.", "error");
    } finally {
      setIsCancelling(false);
    }
  };

  const getStatusBadge = (status: Order["status"] | string) => {
    const norm = String(status || "").trim().toLowerCase();
    switch (norm) {
      case "delivered":
        return (
          <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-50 border border-emerald-200 text-emerald-700 px-3 py-1 text-xs font-bold shadow-2xs">
            <CheckCircle2 className="h-3.5 w-3.5 text-emerald-600" />
            <span>Delivered</span>
          </span>
        );
      case "shipped":
        return (
          <span className="inline-flex items-center gap-1.5 rounded-full bg-amber-50 border border-amber-200 text-amber-800 px-3 py-1 text-xs font-bold shadow-2xs">
            <Truck className="h-3.5 w-3.5 text-amber-600" />
            <span>In Transit</span>
          </span>
        );
      case "processing":
      case "confirmed":
        return (
          <span className="inline-flex items-center gap-1.5 rounded-full bg-blue-50 border border-blue-200 text-blue-700 px-3 py-1 text-xs font-bold shadow-2xs">
            <Clock className="h-3.5 w-3.5 text-blue-600 animate-pulse" />
            <span>{norm === "confirmed" ? "Confirmed" : "Processing"}</span>
          </span>
        );
      case "cancelled":
        return (
          <span className="inline-flex items-center gap-1.5 rounded-full bg-red-50 border border-red-200 text-red-600 px-3 py-1 text-xs font-bold shadow-2xs">
            <XCircle className="h-3.5 w-3.5 text-red-600" />
            <span>Cancelled</span>
          </span>
        );
      default:
        return (
          <span className="rounded-full bg-slate-100 border border-slate-200 text-slate-700 px-3 py-1 text-xs font-bold">
            {status}
          </span>
        );
    }
  };

  const totalItemsCount = (order.items || []).reduce((acc, it) => acc + (it.quantity || 1), 0);
  const address = order.shippingAddress || {
    fullName: order.customerName || "Customer",
    street: "Address on file",
    city: "City",
    state: "State",
    pinCode: "",
    phone: "",
  };

  const paymentStatus = order.paymentStatus || "Pending";
  const isPaid = paymentStatus.toLowerCase() === "paid" || paymentStatus.toLowerCase() === "completed";

  return (
    <>
      <div className="rounded-3xl bg-white border border-slate-200 overflow-hidden shadow-xs transition-all hover:border-blue-400 hover:shadow-md">
        {/* Top Header Strip */}
        <div className="flex flex-wrap items-center justify-between gap-3 bg-slate-50/80 px-5 sm:px-6 py-4 border-b border-slate-200 text-xs">
          <div className="flex flex-wrap items-center gap-4 sm:gap-6">
            <div>
              <span className="text-[10px] text-slate-500 uppercase tracking-wider block font-bold">
                Order Number
              </span>
              <span className="font-bold text-slate-900 font-mono text-sm">{order.orderNumber}</span>
            </div>

            <div>
              <span className="text-[10px] text-slate-500 uppercase tracking-wider block font-bold">
                Date Placed
              </span>
              <span className="font-semibold text-slate-800">{order.date}</span>
            </div>

            <div>
              <span className="text-[10px] text-slate-500 uppercase tracking-wider block font-bold">
                Total Amount
              </span>
              <span className="font-bold text-blue-600 text-sm">
                {formatCurrency(order.totalAmount)}
              </span>
            </div>
          </div>

          <div className="flex items-center gap-3">
            {getStatusBadge(currentStatus)}

            <button
              type="button"
              onClick={() => setExpanded(!expanded)}
              aria-label={expanded ? "Hide order details" : "View order details"}
              className="inline-flex items-center gap-1 rounded-xl border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-100 transition-colors cursor-pointer"
            >
              <span>{expanded ? "Hide Details" : "View Details"}</span>
              {expanded ? <ChevronUp className="h-3.5 w-3.5" /> : <ChevronDown className="h-3.5 w-3.5" />}
            </button>
          </div>
        </div>

        {/* Main Items Listing */}
        <div className="p-5 sm:p-6 space-y-4">
          {order.items.map((item, idx) => (
            <div
              key={`${item.productId}-${idx}`}
              className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 last:pb-0 border-b last:border-b-0 border-slate-100"
            >
              <div className="flex items-center gap-3.5">
                <Link
                  href={item.slug ? `/products/${item.slug}` : `/products`}
                  className="relative h-16 w-16 shrink-0 rounded-xl bg-slate-50 border border-slate-200 overflow-hidden p-1 flex items-center justify-center group"
                >
                  {item.image && (item.image.startsWith("/") || item.image.startsWith("http")) ? (
                    <Image
                      src={item.image}
                      alt={item.name}
                      fill
                      sizes="64px"
                      unoptimized
                      className="object-contain p-1 transition-transform group-hover:scale-105"
                    />
                  ) : (
                    <ShoppingBag className="h-6 w-6 text-slate-400" />
                  )}
                </Link>

                <div>
                  <div className="flex items-center gap-2 mb-0.5">
                    {item.condition && (
                      <Badge variant={item.condition === "Brand New" ? "new" : "used"} size="sm">
                        {item.condition}
                      </Badge>
                    )}
                    <span className="text-[11px] text-slate-500 font-medium">Qty: {item.quantity}</span>
                  </div>

                  <Link
                    href={item.slug ? `/products/${item.slug}` : `/products`}
                    className="text-xs sm:text-sm font-bold text-slate-900 hover:text-blue-600 transition-colors line-clamp-1"
                  >
                    {item.name}
                  </Link>

                  <span className="text-xs font-semibold text-slate-600">
                    {formatCurrency(item.price)} each
                  </span>
                </div>
              </div>

              <div className="flex sm:flex-col items-center sm:items-end justify-between sm:justify-center gap-1">
                <span className="text-xs text-slate-500 sm:hidden">Item Subtotal:</span>
                <span className="text-sm font-bold text-slate-900">
                  {formatCurrency(item.price * item.quantity)}
                </span>
              </div>
            </div>
          ))}
        </div>

        {/* Action Strip */}
        <div className="flex flex-wrap items-center justify-between gap-3 px-5 sm:px-6 py-3.5 bg-slate-50/60 border-t border-slate-200 text-xs">
          <div className="flex items-center gap-2 text-slate-600">
            <Package className="h-4 w-4 text-blue-600" />
            <span>{order.estimatedDelivery || "Standard Delivery"}</span>
            <span className="text-slate-300">•</span>
            <span>{totalItemsCount} {totalItemsCount === 1 ? "item" : "items"}</span>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {/* 1. Cancel Order Button:
                - Active Red #DC2626 button for Processing status
                - Disabled Grey button with tooltip for Delivered, Shipped, Cancelled statuses */}
            {isEligibleForCancellation ? (
              <button
                type="button"
                onClick={() => setIsCancelModalOpen(true)}
                title="Cancel this pending order"
                className="inline-flex items-center gap-1.5 rounded-xl bg-[#DC2626] hover:bg-red-700 active:bg-red-800 text-white px-3.5 py-1.5 text-xs font-bold transition-all duration-200 hover:shadow-md hover:scale-[1.02] active:scale-[0.98] cursor-pointer"
              >
                <XCircle className="h-3.5 w-3.5 text-white" />
                <span>Cancel Order</span>
              </button>
            ) : (
              <div className="relative group/cancel inline-flex">
                <button
                  type="button"
                  disabled
                  aria-disabled="true"
                  tabIndex={0}
                  className="inline-flex items-center gap-1.5 rounded-xl bg-slate-100 border border-slate-200 text-slate-400 px-3.5 py-1.5 text-xs font-semibold cursor-not-allowed select-none transition-colors"
                >
                  <XCircle className="h-3.5 w-3.5 text-slate-400" />
                  <span>Cancel Order</span>
                </button>
                
                {/* Tooltip explaining why cancellation is unavailable */}
                <div className="pointer-events-none absolute bottom-full left-1/2 -translate-x-1/2 mb-2 hidden group-hover/cancel:flex flex-col items-center z-40 w-56 animate-in fade-in zoom-in-95 duration-150">
                  <div className="rounded-lg bg-slate-900 text-white text-[11px] leading-snug font-medium px-2.5 py-1.5 text-center shadow-xl">
                    {getCancellationUnavailableReason(normalizedStatus)}
                  </div>
                  <div className="h-1.5 w-3 -mt-0.5 bg-slate-900 [clip-path:polygon(0_0,100%_0,50%_100%)]" />
                </div>
              </div>
            )}

            {/* 2. Track Order Button */}
            <Link
              href={`/track-order?orderNumber=${order.orderNumber}`}
              className="inline-flex items-center gap-1.5 rounded-xl border border-blue-200 bg-blue-50 hover:bg-blue-100 text-blue-700 px-3 py-1.5 text-xs font-bold transition-colors cursor-pointer"
            >
              <Truck className="h-3.5 w-3.5 text-blue-600" />
              <span>Track Order</span>
            </Link>

            {/* 3. Buy Again Button */}
            <button
              type="button"
              onClick={handleBuyAgain}
              className="inline-flex items-center gap-1.5 rounded-xl bg-blue-600 hover:bg-blue-700 active:bg-blue-800 text-white px-3.5 py-1.5 text-xs font-bold transition-all duration-200 hover:shadow-sm cursor-pointer"
            >
              <Repeat className="h-3.5 w-3.5" />
              <span>Buy Again</span>
            </button>

            {/* 4. Invoice Button */}
            <button
              type="button"
              onClick={() => showToast("Invoice Generated", `Tax invoice for ${order.orderNumber} downloaded.`, "info")}
              className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white hover:bg-slate-100 text-slate-700 px-3 py-1.5 text-xs font-semibold transition-colors cursor-pointer"
            >
              <FileText className="h-3.5 w-3.5 text-slate-500" />
              <span>Invoice</span>
            </button>
          </div>
        </div>

        {/* Expandable Order Details (Shipping, Payment, Tracking, Financial Summary) */}
        {expanded && (
          <div className="p-5 sm:p-6 bg-slate-50/70 border-t border-slate-200 text-xs grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-5 animate-in slide-in-from-top-2 duration-150">
            {/* Shipping Address */}
            <div>
              <h5 className="font-bold text-slate-900 flex items-center gap-1.5 mb-1.5">
                <MapPin className="h-3.5 w-3.5 text-blue-600" />
                <span>Delivery Address</span>
              </h5>
              <p className="font-semibold text-slate-800">{address.fullName}</p>
              <p className="text-slate-600">{address.street}</p>
              <p className="text-slate-600">
                {address.city}{address.state ? `, ${address.state}` : ""}{address.pinCode ? ` – ${address.pinCode}` : ""}
              </p>
              {address.phone && (
                <p className="text-slate-500 mt-1">Phone: {address.phone}</p>
              )}
            </div>

            {/* Payment Method */}
            <div>
              <h5 className="font-bold text-slate-900 flex items-center gap-1.5 mb-1.5">
                <CreditCard className="h-3.5 w-3.5 text-slate-700" />
                <span>Payment Information</span>
              </h5>
              <p className="font-semibold text-slate-800">{order.paymentMethod || "Cash on Delivery"}</p>
              <div className="mt-1 flex items-center gap-1.5">
                <span className="text-slate-500">Status:</span>
                <span className={`inline-block px-2 py-0.5 rounded-full text-[10px] font-bold ${
                  isPaid ? "bg-emerald-50 text-emerald-700 border border-emerald-200" : "bg-amber-50 text-amber-800 border border-amber-200"
                }`}>
                  {paymentStatus}
                </span>
              </div>
              <p className="text-slate-500 mt-1">Taxes: Included (GST 18%)</p>
            </div>

            {/* Shipment Tracking */}
            <div>
              <h5 className="font-bold text-slate-900 flex items-center gap-1.5 mb-1.5">
                <Truck className="h-3.5 w-3.5 text-blue-600" />
                <span>Logistics & Tracking</span>
              </h5>
              <p className="text-slate-600">
                Carrier: <strong>{order.carrier || "BlueDart Express"}</strong>
              </p>
              {order.trackingNumber && (
                <p className="text-slate-600 mt-0.5">
                  AWB Tracking: <span className="font-mono font-bold text-slate-900">{order.trackingNumber}</span>
                </p>
              )}
              <p className="text-[11px] text-blue-600 mt-1 font-semibold">
                30-Point Inspected & Sealed Box
              </p>
            </div>

            {/* Order Summary & Financial Breakdown */}
            <div className="rounded-xl bg-white p-3 border border-slate-200">
              <h5 className="font-bold text-slate-900 flex items-center gap-1.5 mb-2">
                <Receipt className="h-3.5 w-3.5 text-blue-600" />
                <span>Order Summary</span>
              </h5>
              <div className="space-y-1 text-[11px]">
                <div className="flex justify-between text-slate-600">
                  <span>Items Subtotal:</span>
                  <span className="font-semibold text-slate-800">{formatCurrency(order.subtotal || order.totalAmount)}</span>
                </div>
                {order.discount > 0 && (
                  <div className="flex justify-between text-emerald-600">
                    <span>Discount:</span>
                    <span className="font-semibold">-{formatCurrency(order.discount)}</span>
                  </div>
                )}
                <div className="flex justify-between text-slate-600">
                  <span>Delivery Charge:</span>
                  <span className="font-semibold text-slate-800">
                    {order.shipping === 0 ? "FREE" : formatCurrency(order.shipping || 0)}
                  </span>
                </div>
                <div className="border-t border-slate-200 pt-1.5 flex justify-between font-bold text-xs text-slate-900">
                  <span>Total Amount:</span>
                  <span className="text-blue-600">{formatCurrency(order.totalAmount)}</span>
                </div>
              </div>
            </div>
          </div>
        )}
      </div>

      {/* Professional Cancellation Confirmation Modal */}
      {isCancelModalOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="cancel-dialog-title"
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-xs animate-in fade-in duration-150"
          onClick={(e) => {
            if (e.target === e.currentTarget && !isCancelling) {
              setIsCancelModalOpen(false);
            }
          }}
        >
          <div className="relative w-full max-w-md rounded-3xl bg-white border border-slate-200 p-6 sm:p-7 shadow-2xl animate-in zoom-in-95 duration-150 text-left">
            {/* Close X Button */}
            <button
              type="button"
              disabled={isCancelling}
              onClick={() => setIsCancelModalOpen(false)}
              aria-label="Close modal"
              className="absolute right-4 top-4 rounded-xl p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-700 transition-colors cursor-pointer disabled:opacity-50"
            >
              <X className="h-5 w-5" />
            </button>

            {/* Modal Icon */}
            <div className="mb-4 flex h-13 w-13 items-center justify-center rounded-2xl bg-red-50 text-red-600 border border-red-100">
              <AlertTriangle className="h-6 w-6 stroke-[2.2]" />
            </div>

            {/* Modal Heading & Question */}
            <h3 id="cancel-dialog-title" className="text-lg font-bold text-slate-900">
              Cancel Order
            </h3>
            <p className="mt-1 text-sm font-semibold text-slate-800">
              Are you sure you want to cancel this order?
            </p>

            {/* Order Details Brief Box */}
            <div className="mt-4 rounded-2xl bg-slate-50 border border-slate-200 p-3.5 space-y-2 text-xs">
              <div className="flex justify-between items-center">
                <span className="text-slate-500 font-medium">Order Number:</span>
                <span className="font-mono font-bold text-slate-900">{order.orderNumber}</span>
              </div>
              <div className="flex justify-between items-center">
                <span className="text-slate-500 font-medium">Items Count:</span>
                <span className="font-semibold text-slate-800">{totalItemsCount} {totalItemsCount === 1 ? "item" : "items"}</span>
              </div>
              <div className="flex justify-between items-center">
                <span className="text-slate-500 font-medium">Refund/Total:</span>
                <span className="font-bold text-blue-600">{formatCurrency(order.totalAmount)}</span>
              </div>
            </div>

            <p className="mt-3 text-xs text-slate-500 leading-relaxed">
              Once cancelled, shipment processing will be stopped immediately and the reserved inventory will be restored. This action cannot be undone.
            </p>

            {/* Modal Action Buttons */}
            <div className="mt-6 flex flex-col sm:flex-row-reverse items-center gap-2.5">
              {/* Yes, Cancel Order Button */}
              <button
                type="button"
                disabled={isCancelling}
                onClick={handleConfirmCancel}
                className="w-full sm:w-auto flex-1 inline-flex items-center justify-center gap-2 rounded-xl bg-[#DC2626] hover:bg-red-700 active:bg-red-800 text-white px-5 py-2.5 text-xs font-bold transition-all shadow-sm hover:shadow cursor-pointer disabled:opacity-60"
              >
                {isCancelling ? (
                  <>
                    <Loader2 className="h-4 w-4 animate-spin text-white" />
                    <span>Cancelling Order...</span>
                  </>
                ) : (
                  <>
                    <XCircle className="h-4 w-4 text-white" />
                    <span>Yes, Cancel Order</span>
                  </>
                )}
              </button>

              {/* Keep Order Button */}
              <button
                type="button"
                disabled={isCancelling}
                onClick={() => setIsCancelModalOpen(false)}
                className="w-full sm:w-auto flex-1 inline-flex items-center justify-center rounded-xl border border-slate-300 bg-white hover:bg-slate-50 active:bg-slate-100 text-slate-700 px-5 py-2.5 text-xs font-semibold transition-colors cursor-pointer disabled:opacity-60"
              >
                Keep Order
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}