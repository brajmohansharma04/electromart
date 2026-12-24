import { OrderStatus } from "./order.types";

export interface AdminStats {
  totalRevenue: number;
  revenueChange: number; // percentage
  totalOrders: number;
  ordersChange: number;
  totalProducts: number;
  productsChange: number;
  totalCustomers: number;
  customersChange: number;
  avgOrderValue: number;
  conversionRate: number;
}

export interface MonthlySalesData {
  month: string;
  year?: number;
  revenue: number; // in INR
  orders: number;
}

export interface CategorySalesData {
  category: string;
  slug?: string;
  salesCount: number;
  revenue: number;
  percentage: number;
  count?: number;
}

export interface AdminCustomer {
  id: string;
  name: string;
  email: string;
  phone: string;
  city: string;
  state: string;
  totalOrders: number;
  totalSpent: number;
  status: "Active" | "Inactive";
  joinedDate: string;
  avatarUrl?: string;
}

export interface AdminOrderProductItem {
  productId: string;
  name: string;
  price: number;
  quantity: number;
  image?: string;
  condition?: string;
}

export interface AdminOrder {
  id: string;
  orderNumber: string;
  customerName: string;
  customerEmail: string;
  customerPhone: string;
  date: string;
  status: OrderStatus;
  items: AdminOrderProductItem[];
  subtotal: number;
  shipping: number;
  discount: number;
  totalAmount: number;
  paymentMethod: string;
  paymentProvider?: "cod" | "razorpay" | string;
  paymentStatus: "Paid" | "Pending" | "Failed" | "Refunded";
  razorpayOrderId?: string;
  razorpayPaymentId?: string;
  transactionReference?: string;
  shippingAddress: {
    fullName: string;
    street: string;
    city: string;
    state: string;
    pinCode: string;
    phone: string;
  };
}
