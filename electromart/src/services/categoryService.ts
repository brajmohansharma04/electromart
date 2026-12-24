import { Category } from "@/types/category.types";
import { categories as fallbackCategories } from "@/data/categories";
import { API_BASE_URL } from "@/config/api";

/**
 * Fetch all categories from backend API with static fallback
 */
export async function getAllCategories(): Promise<Category[]> {
  try {
    const res = await fetch(`${API_BASE_URL}/api/categories`, {
      next: { revalidate: 60 },
    });

    if (res.ok) {
      const json = await res.json();
      if (json.success && Array.isArray(json.data) && json.data.length > 0) {
        return json.data;
      }
    }
  } catch {
    // Backend offline or build time - fallback to static categories
  }

  return fallbackCategories;
}

/**
 * Fetch single category by slug or id from backend API with static fallback
 */
export async function getCategoryBySlug(slug: string): Promise<Category | null> {
  try {
    const res = await fetch(`${API_BASE_URL}/api/categories/${encodeURIComponent(slug)}`, {
      next: { revalidate: 60 },
    });

    if (res.ok) {
      const json = await res.json();
      if (json.success && json.data) {
        return json.data;
      }
    }
  } catch {
    // Backend offline or build time - fallback
  }

  return fallbackCategories.find((c) => c.slug === slug || c.id === slug) || null;
}
