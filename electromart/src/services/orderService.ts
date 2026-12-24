import { Order } from "@/types/order.types";
import { API_BASE_URL, getApiConfigError, parseApiJson } from "@/config/api";

export interface CreateOrderPayload {
  items: Array<{
    productId: string;
    slug?: string;
    name?: string;
    quantity: number;
    price?: number;
    image?: string;
    condition?: string;
  }>;
  shippingAddress: {
    fullName: string;
    street: string;
    city: string;
    state: string;
    pinCode: string;
    phone: string;
  };
  email?: string;
  paymentMethod: string;
  notes?: string;
  couponCode?: string;
  idempotencyKey?: string;
}

export interface CreateRazorpayOrderPayload {
  items?: CreateOrderPayload["items"];
  shippingAddress?: CreateOrderPayload["shippingAddress"];
  couponCode?: string;
  idempotencyKey?: string;
  existingOrderNumber?: string;
}

export interface CreateRazorpayOrderResponse {
  success: boolean;
  message?: string;
  code?: string;
  keyId?: string;
  testMode?: boolean;
  orderNumber?: string;
  razorpayOrderId?: string;
  amount?: number;
  currency?: string;
  totalAmount?: number;
  duplicate?: boolean;
}

export interface VerifyRazorpayPaymentPayload {
  orderNumber: string;
  razorpay_order_id: string;
  razorpay_payment_id: string;
  razorpay_signature: string;
}

export interface OrderApiResponse {
  success: boolean;
  message?: string;
  order?: Order;
  orders?: Order[];
  count?: number;
  error?: string;
}

/**
 * Place a new order with backend server-side price calculation and stock validation
 */
export async function createOrder(payload: CreateOrderPayload): Promise<OrderApiResponse> {
  try {
    const res = await fetch(`${API_BASE_URL}/api/orders`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      credentials: "include",
      body: JSON.stringify(payload),
    });

    return await parseApiJson<OrderApiResponse>(res);
  } catch (error) {
    console.error("Order service createOrder error:", error);
    return {
      success: false,
      message: getApiConfigError() || (error instanceof Error ? error.message : "Network error: Unable to connect to order server. Please check your connection."),
    };
  }
}

/**
 * Fetch all orders belonging to the currently authenticated user
 */
export async function getMyOrders(): Promise<OrderApiResponse> {
  try {
    const res = await fetch(`${API_BASE_URL}/api/orders/my-orders`, {
      method: "GET",
      headers: {
        "Content-Type": "application/json",
      },
      credentials: "include",
    });

    const data = await res.json();
    return data;
  } catch (error) {
    console.error("Order service getMyOrders error:", error);
    return {
      success: false,
      orders: [],
      message: "Network error: Unable to fetch orders from server.",
    };
  }
}

/**
 * Fetch a single order by orderNumber or ID
 */
export async function getOrderById(identifier: string): Promise<OrderApiResponse> {
  try {
    const res = await fetch(`${API_BASE_URL}/api/orders/${encodeURIComponent(identifier)}`, {
      method: "GET",
      headers: {
        "Content-Type": "application/json",
      },
      credentials: "include",
    });

    const data = await res.json();
    return data;
  } catch (error) {
    console.error("Order service getOrderById error:", error);
    return {
      success: false,
      message: "Network error: Unable to fetch order details.",
    };
  }
}

/**
 * Cancel an order and restore stock
 */
export async function cancelOrder(identifier: string): Promise<OrderApiResponse> {
  try {
    const res = await fetch(`${API_BASE_URL}/api/orders/${encodeURIComponent(identifier)}/cancel`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      credentials: "include",
    });

    const data = await res.json();
    return data;
  } catch (error) {
    console.error("Order service cancelOrder error:", error);
    return {
      success: false,
      message: "Network error: Unable to cancel order.",
    };
  }
}

/**
 * Create (or retry) a server-calculated Razorpay order
 */
export async function createRazorpayOrder(
  payload: CreateRazorpayOrderPayload
): Promise<CreateRazorpayOrderResponse> {
  try {
    const res = await fetch(`${API_BASE_URL}/api/orders/razorpay/create-order`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      credentials: "include",
      body: JSON.stringify(payload),
    });

    return await parseApiJson<CreateRazorpayOrderResponse>(res);
  } catch (error) {
    console.error("Order service createRazorpayOrder error:", error);
    return {
      success: false,
      message: getApiConfigError() || (error instanceof Error ? error.message : "Network error: Unable to initialize Razorpay payment."),
    };
  }
}

/**
 * Verify Razorpay payment signature and confirm order server-side
 */
export async function verifyRazorpayPayment(
  payload: VerifyRazorpayPaymentPayload
): Promise<OrderApiResponse> {
  try {
    const res = await fetch(`${API_BASE_URL}/api/orders/razorpay/verify`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      credentials: "include",
      body: JSON.stringify(payload),
    });

    return await parseApiJson<OrderApiResponse>(res);
  } catch (error) {
    console.error("Order service verifyRazorpayPayment error:", error);
    return {
      success: false,
      message: getApiConfigError() || (error instanceof Error ? error.message : "Network error: Unable to verify payment with server."),
    };
  }
}

/**
 * Notify backend when Razorpay checkout fails or is dismissed so reserved stock is released
 */
export async function reportRazorpayFailure(payload: {
  orderNumber: string;
  reason?: string;
}): Promise<OrderApiResponse> {
  try {
    const res = await fetch(`${API_BASE_URL}/api/orders/razorpay/failure`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      credentials: "include",
      body: JSON.stringify(payload),
    });

    return await res.json();
  } catch (error) {
    console.error("Order service reportRazorpayFailure error:", error);
    return {
      success: false,
      message: "Network error: Could not record payment failure.",
    };
  }
}
