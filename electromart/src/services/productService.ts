import { Product } from "@/types/product.types";
import { products as fallbackProducts } from "@/data/products";
import { API_BASE_URL, buildApiUrl } from "@/config/api";

export interface ProductFetchResult {
  product: Product | null;
  error: string | null;
  isFallback: boolean;
}

/**
 * Fetch products from Express backend / MongoDB Atlas with static fallback
 */
export async function getAllProducts(query?: Record<string, string | number | boolean>): Promise<Product[]> {
  try {
    const res = await fetch(buildApiUrl("/api/products", { limit: "50", ...query }), {
      next: { revalidate: 30 },
    });

    if (res.ok) {
      const json = await res.json();
      if (json.success && Array.isArray(json.data) && json.data.length > 0) {
        return json.data;
      }
    }
  } catch {
    // Backend offline or during build - fallback gracefully
  }

  // Fallback to static products
  let filtered = [...fallbackProducts];
  if (query?.productType) {
    filtered = filtered.filter((p) => p.productType === query.productType);
  }
  if (query?.category && query.category !== "all") {
    filtered = filtered.filter((p) => p.category === query.category);
  }
  if (query?.isFeatured) {
    filtered = filtered.filter((p) => p.isFeatured);
  }
  if (query?.isNewArrival) {
    filtered = filtered.filter((p) => p.isNewArrival);
  }
  return filtered;
}

/**
 * Fetch a single product by slug or ID with explicit status for not-found vs API error handling,
 * preserving static products as a safe fallback when appropriate.
 */
export async function getProductBySlugWithStatus(slug: string): Promise<ProductFetchResult> {
  const staticFallback =
    fallbackProducts.find((p) => p.slug === slug || p.id === slug) || null;

  try {
    const res = await fetch(`${API_BASE_URL}/api/products/${encodeURIComponent(slug)}`, {
      cache: "no-store",
    });

    if (res.ok) {
      const json = await res.json();
      if (json.success && json.data) {
        return { product: json.data, error: null, isFallback: false };
      }
    }

    if (res.status === 404) {
      if (staticFallback) {
        return { product: staticFallback, error: null, isFallback: true };
      }
      return { product: null, error: null, isFallback: false };
    }

    if (staticFallback) {
      return { product: staticFallback, error: null, isFallback: true };
    }

    return {
      product: null,
      error: "Unable to load product details from the catalog service. Please try again.",
      isFallback: false,
    };
  } catch {
    if (staticFallback) {
      return { product: staticFallback, error: null, isFallback: true };
    }
    return {
      product: null,
      error: "Unable to connect to the product catalog server. Please try again shortly.",
      isFallback: false,
    };
  }
}

/**
 * Fetch a single product by slug or ID with static fallback
 */
export async function getProductBySlug(slug: string): Promise<Product | null> {
  const result = await getProductBySlugWithStatus(slug);
  return result.product;
}

/**
 * Get Brand New products
 */
export async function getNewProducts(): Promise<Product[]> {
  return getAllProducts({ productType: "new" });
}

/**
 * Get Certified Used / Refurbished products
 */
export async function getUsedProducts(): Promise<Product[]> {
  return getAllProducts({ productType: "used" });
}

/**
 * Get Featured products
 */
export async function getFeaturedProducts(): Promise<Product[]> {
  return getAllProducts({ isFeatured: true });
}

/**
 * Get New Arrivals
 */
export async function getNewArrivals(): Promise<Product[]> {
  return getAllProducts({ isNewArrival: true });
}

/**
 * Search products
 */
export async function searchProducts(searchTerm: string): Promise<Product[]> {
  return getAllProducts({ q: searchTerm });
}
