export type ProductCondition =
  | "Brand New"
  | "Like New"
  | "Excellent"
  | "Good"
  | "Fair"
  | "Refurbished";

export type ProductType = "new" | "used";

export interface Product {
  id: string;
  name: string;
  slug: string;
  brand: string;
  category: string;
  description: string;
  price: number;
  originalPrice: number;
  discount?: number;
  images: string[];
  rating: number;
  reviewCount: number;
  productType: ProductType;
  condition?: ProductCondition;
  stock: number;
  specifications?: Record<string, string>;
  warranty?: string;
  isFeatured?: boolean;
  isNewArrival?: boolean;

  // Specific to used / refurbished products
  purchaseYear?: number;
  batteryHealth?: number;
  physicalCondition?: string;
  accessories?: string[];
  knownDefects?: string;
  inspectionStatus?: string;
}
