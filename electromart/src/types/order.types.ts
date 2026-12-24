export type OrderStatus =
  | "Processing"
  | "Confirmed"
  | "Shipped"
  | "Delivered"
  | "Cancelled";

export interface OrderItem {
  productId: string;
  name: string;
  slug: string;
  price: number;
  quantity: number;
  image?: string;
  condition?: string;
}

export interface Order {
  id: string;
  orderNumber: string;
  date: string;
  status: OrderStatus;
  items: OrderItem[];
  subtotal: number;
  discount: number;
  shipping: number;
  totalAmount: number;
  paymentMethod: string;
  paymentProvider?: "cod" | "razorpay" | string;
  paymentStatus?: string;
  razorpayOrderId?: string;
  razorpayPaymentId?: string;
  transactionReference?: string;
  deliveryCharge?: number;
  customerName?: string;
  customerEmail?: string;
  shippingAddress: {
    fullName: string;
    street: string;
    city: string;
    state: string;
    pinCode: string;
    phone: string;
  };
  trackingNumber?: string;
  carrier?: string;
  estimatedDelivery?: string;
}

export interface UserAddress {
  id: string;
  type: "Home" | "Work" | "Other";
  fullName: string;
  street: string;
  city: string;
  state: string;
  pinCode: string;
  phone: string;
  isDefault: boolean;
}

export interface UserProfile {
  id: string;
  fullName: string;
  email: string;
  phone: string;
  memberSince: string;
  avatarUrl?: string;
  addresses: UserAddress[];
}
