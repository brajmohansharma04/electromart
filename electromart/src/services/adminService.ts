import { AdminStats, AdminOrder, AdminCustomer, MonthlySalesData, CategorySalesData } from "@/types/admin.types";
import { Product } from "@/types/product.types";
import { OrderStatus } from "@/types/order.types";
import { API_BASE_URL, buildApiUrl } from "@/config/api";

export interface DashboardApiResponse {
  success: boolean;
  message?: string;
  stats?: AdminStats & {
    inStockCount?: number;
    lowStockCount?: number;
    outOfStockCount?: number;
  };
  monthlySales?: MonthlySalesData[];
  categoryBreakdown?: Array<{
    category: string;
    slug?: string;
    count: number;
    salesCount?: number;
    revenue?: number;
    percentage: number;
  }>;
  categorySales?: CategorySalesData[];
  recentOrders?: AdminOrder[];
}

export interface AdminProductsApiResponse {
  success: boolean;
  message?: string;
  count?: number;
  total?: number;
  products?: Product[];
}

export interface AdminOrdersApiResponse {
  success: boolean;
  message?: string;
  count?: number;
  total?: number;
  orders?: AdminOrder[];
}

export interface AdminCustomersApiResponse {
  success: boolean;
  message?: string;
  count?: number;
  total?: number;
  customers?: AdminCustomer[];
}

export interface UploadProductImageResponse {
  success: boolean;
  message?: string;
  code?: string;
  secure_url?: string;
  public_id?: string;
}

/**
 * Upload a product image securely via backend to Cloudinary
 */
export async function uploadAdminProductImage(file: File): Promise<UploadProductImageResponse> {
  try {
    const formData = new FormData();
    formData.append("image", file);

    const res = await fetch(`${API_BASE_URL}/api/admin/products/upload-image`, {
      method: "POST",
      credentials: "include",
      body: formData,
    });

    return await res.json();
  } catch (error) {
    console.error("uploadAdminProductImage error:", error);
    return {
      success: false,
      message: "Network error: Failed to upload product image.",
    };
  }
}

/**
 * Fetch Admin Dashboard KPI statistics, recent orders, and category breakdown
 */
export async function getAdminDashboardStats(): Promise<DashboardApiResponse> {
  try {
    const res = await fetch(`${API_BASE_URL}/api/admin/dashboard`, {
      method: "GET",
      headers: { "Content-Type": "application/json" },
      credentials: "include",
    });

    const data = await res.json();
    return data;
  } catch (error) {
    console.error("getAdminDashboardStats error:", error);
    return {
      success: false,
      message: "Network error: Failed to fetch admin dashboard statistics.",
    };
  }
}

/**
 * List products for admin management
 */
export async function getAdminProducts(query?: Record<string, string>): Promise<AdminProductsApiResponse> {
  try {
    const res = await fetch(buildApiUrl("/api/admin/products", query), {
      method: "GET",
      headers: { "Content-Type": "application/json" },
      credentials: "include",
    });

    return await res.json();
  } catch (error) {
    console.error("getAdminProducts error:", error);
    return { success: false, message: "Network error: Failed to fetch products." };
  }
}

/**
 * Create a new product as admin
 */
export async function createAdminProduct(payload: Partial<Product>): Promise<{ success: boolean; message?: string; product?: Product }> {
  try {
    const res = await fetch(`${API_BASE_URL}/api/admin/products`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      credentials: "include",
      body: JSON.stringify(payload),
    });

    return await res.json();
  } catch (error) {
    console.error("createAdminProduct error:", error);
    return { success: false, message: "Network error: Failed to create product." };
  }
}

/**
 * Update an existing product
 */
export async function updateAdminProduct(id: string, payload: Partial<Product>): Promise<{ success: boolean; message?: string; product?: Product }> {
  try {
    const res = await fetch(`${API_BASE_URL}/api/admin/products/${encodeURIComponent(id)}`, {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      credentials: "include",
      body: JSON.stringify(payload),
    });

    return await res.json();
  } catch (error) {
    console.error("updateAdminProduct error:", error);
    return { success: false, message: "Network error: Failed to update product." };
  }
}

/**
 * Delete a product
 */
export async function deleteAdminProduct(id: string): Promise<{ success: boolean; message?: string }> {
  try {
    const res = await fetch(`${API_BASE_URL}/api/admin/products/${encodeURIComponent(id)}`, {
      method: "DELETE",
      headers: { "Content-Type": "application/json" },
      credentials: "include",
    });

    return await res.json();
  } catch (error) {
    console.error("deleteAdminProduct error:", error);
    return { success: false, message: "Network error: Failed to delete product." };
  }
}

/**
 * List orders for admin management
 */
export async function getAdminOrders(query?: Record<string, string>): Promise<AdminOrdersApiResponse> {
  try {
    const res = await fetch(buildApiUrl("/api/admin/orders", query), {
      method: "GET",
      headers: { "Content-Type": "application/json" },
      credentials: "include",
    });

    return await res.json();
  } catch (error) {
    console.error("getAdminOrders error:", error);
    return { success: false, message: "Network error: Failed to fetch orders." };
  }
}

/**
 * Update order status
 */
export async function updateAdminOrderStatus(
  id: string,
  payload: { orderStatus?: OrderStatus; paymentStatus?: string; carrier?: string; trackingNumber?: string }
): Promise<{ success: boolean; message?: string; order?: AdminOrder }> {
  try {
    const res = await fetch(`${API_BASE_URL}/api/admin/orders/${encodeURIComponent(id)}/status`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      credentials: "include",
      body: JSON.stringify(payload),
    });

    return await res.json();
  } catch (error) {
    console.error("updateAdminOrderStatus error:", error);
    return { success: false, message: "Network error: Failed to update order status." };
  }
}

/**
 * List registered customers for admin management
 */
export async function getAdminCustomers(query?: Record<string, string>): Promise<AdminCustomersApiResponse> {
  try {
    const res = await fetch(buildApiUrl("/api/admin/customers", query), {
      method: "GET",
      headers: { "Content-Type": "application/json" },
      credentials: "include",
    });

    return await res.json();
  } catch (error) {
    console.error("getAdminCustomers error:", error);
    return { success: false, message: "Network error: Failed to fetch customers." };
  }
}
