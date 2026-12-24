"use client";

import React, { useState, useMemo, useEffect, useRef } from "react";
import Image from "next/image";
import { 
  Search, 
  Plus, 
  Edit, 
  Trash2, 
  X, 
  AlertCircle,
  Upload,
  ImageIcon,
  Loader2,
  RefreshCw
} from "lucide-react";
import { Product, ProductCondition } from "@/types/product.types";
import { formatCurrency } from "@/utils/formatCurrency";
import { useToast } from "@/components/common/Toast";
import { 
  getAdminProducts, 
  createAdminProduct, 
  updateAdminProduct, 
  deleteAdminProduct,
  uploadAdminProductImage
} from "@/services/adminService";
import { categories as defaultCategories } from "@/data/categories";

const MAX_UPLOAD_SIZE_BYTES = 5 * 1024 * 1024;
const ALLOWED_UPLOAD_TYPES = ["image/jpeg", "image/jpg", "image/png", "image/webp"];

interface AdminProductsViewProps {
  initialProducts: Product[];
}

export default function AdminProductsView({ initialProducts }: AdminProductsViewProps) {
  const [productsList, setProductsList] = useState<Product[]>(initialProducts);
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedCategory, setSelectedCategory] = useState("all");
  const [selectedCondition, setSelectedCondition] = useState("all");

  useEffect(() => {
    let isMounted = true;
    getAdminProducts()
      .then((res) => {
        if (!isMounted) return;
        if (res.success && Array.isArray(res.products) && res.products.length > 0) {
          setProductsList(res.products);
        }
      })
      .catch(() => {});
    return () => {
      isMounted = false;
    };
  }, []);

  // Modals state
  const [isAddModalOpen, setIsAddModalOpen] = useState(false);
  const [editingProduct, setEditingProduct] = useState<Product | null>(null);
  const [deletingProductId, setDeletingProductId] = useState<string | null>(null);

  // New product form
  const [newProductForm, setNewProductForm] = useState({
    name: "",
    brand: "",
    category: "smartphones",
    price: "",
    originalPrice: "",
    productType: "new" as "new" | "used",
    condition: "Brand New" as ProductCondition,
    stock: "15",
    warranty: "1 Year Official Warranty",
    imageUrl: "",
  });

  // Image upload states for Add and Edit forms
  const [addPreviewUrl, setAddPreviewUrl] = useState<string>("");
  const [isUploadingAddImage, setIsUploadingAddImage] = useState(false);
  const [addImageError, setAddImageError] = useState<string | null>(null);
  const addFileInputRef = useRef<HTMLInputElement | null>(null);

  const [editPreviewUrl, setEditPreviewUrl] = useState<string>("");
  const [isUploadingEditImage, setIsUploadingEditImage] = useState(false);
  const [editImageError, setEditImageError] = useState<string | null>(null);
  const editFileInputRef = useRef<HTMLInputElement | null>(null);

  const { showToast } = useToast();

  // Cleanup temporary object URLs on change/unmount
  useEffect(() => {
    return () => {
      if (addPreviewUrl.startsWith("blob:")) {
        URL.revokeObjectURL(addPreviewUrl);
      }
    };
  }, [addPreviewUrl]);

  useEffect(() => {
    return () => {
      if (editPreviewUrl.startsWith("blob:")) {
        URL.revokeObjectURL(editPreviewUrl);
      }
    };
  }, [editPreviewUrl]);

  const validateClientImage = (file: File): string | null => {
    if (!ALLOWED_UPLOAD_TYPES.includes(file.type.toLowerCase())) {
      return "Unsupported file type. Please select a JPG, PNG, or WebP image.";
    }
    if (file.size > MAX_UPLOAD_SIZE_BYTES) {
      return "Image exceeds the 5 MB size limit. Please choose a smaller image.";
    }
    return null;
  };

  const resetAddImageState = () => {
    setAddPreviewUrl("");
    setAddImageError(null);
    setIsUploadingAddImage(false);
    if (addFileInputRef.current) addFileInputRef.current.value = "";
  };

  const resetEditImageState = () => {
    setEditPreviewUrl("");
    setEditImageError(null);
    setIsUploadingEditImage(false);
    if (editFileInputRef.current) editFileInputRef.current.value = "";
  };

  const handleAddImageSelect = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const validationError = validateClientImage(file);
    if (validationError) {
      setAddImageError(validationError);
      showToast("Invalid Image", validationError, "warning");
      if (addFileInputRef.current) addFileInputRef.current.value = "";
      return;
    }

    const localPreview = URL.createObjectURL(file);
    setAddPreviewUrl(localPreview);
    setAddImageError(null);
    setIsUploadingAddImage(true);

    const res = await uploadAdminProductImage(file);
    setIsUploadingAddImage(false);

    if (res.success && res.secure_url) {
      setNewProductForm((prev) => ({ ...prev, imageUrl: res.secure_url! }));
      setAddPreviewUrl(res.secure_url);
      showToast("Image Uploaded", "Product image uploaded securely to Cloudinary.", "success");
    } else {
      const errMsg = res.message || "Failed to upload product image.";
      setAddImageError(errMsg);
      setAddPreviewUrl(newProductForm.imageUrl || "");
      showToast("Upload Failed", errMsg, "warning");
    }
  };

  const handleEditImageSelect = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file || !editingProduct) return;

    const validationError = validateClientImage(file);
    if (validationError) {
      setEditImageError(validationError);
      showToast("Invalid Image", validationError, "warning");
      if (editFileInputRef.current) editFileInputRef.current.value = "";
      return;
    }

    const localPreview = URL.createObjectURL(file);
    setEditPreviewUrl(localPreview);
    setEditImageError(null);
    setIsUploadingEditImage(true);

    const res = await uploadAdminProductImage(file);
    setIsUploadingEditImage(false);

    if (res.success && res.secure_url) {
      const remainingImages = Array.isArray(editingProduct.images)
        ? editingProduct.images.slice(1)
        : [];
      setEditingProduct((prev) =>
        prev ? { ...prev, images: [res.secure_url!, ...remainingImages] } : prev
      );
      setEditPreviewUrl(res.secure_url);
      showToast("Image Replaced", "New product image uploaded to Cloudinary.", "success");
    } else {
      const errMsg = res.message || "Failed to upload replacement image.";
      setEditImageError(errMsg);
      setEditPreviewUrl("");
      showToast("Upload Failed", errMsg, "warning");
    }
  };

  const categories = useMemo(() => {
    const set = new Set(productsList.map((p) => p.category));
    return ["all", ...Array.from(set)];
  }, [productsList]);

  // Filtered products
  const filteredProducts = useMemo(() => {
    return productsList.filter((product) => {
      const matchSearch =
        product.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
        product.brand.toLowerCase().includes(searchQuery.toLowerCase());
      
      const matchCategory =
        selectedCategory === "all" || product.category === selectedCategory;

      const matchCondition =
        selectedCondition === "all" || product.productType === selectedCondition;

      return matchSearch && matchCategory && matchCondition;
    });
  }, [productsList, searchQuery, selectedCategory, selectedCondition]);

  // Handle Add Product
  const handleAddProduct = async (e: React.FormEvent) => {
    e.preventDefault();
    if (isUploadingAddImage) {
      showToast("Upload In Progress", "Please wait for the product image upload to finish.", "info");
      return;
    }
    if (!newProductForm.name || !newProductForm.price || !newProductForm.brand) {
      showToast("Validation Error", "Please fill required fields (Name, Brand, Price).", "warning");
      return;
    }

    const priceNum = parseInt(newProductForm.price, 10) || 999;
    const origNum = newProductForm.originalPrice ? parseInt(newProductForm.originalPrice, 10) : priceNum;
    const stockNum = parseInt(newProductForm.stock, 10) || 10;

    const res = await createAdminProduct({
      name: newProductForm.name,
      brand: newProductForm.brand,
      category: newProductForm.category,
      price: priceNum,
      originalPrice: origNum,
      stock: stockNum,
      productType: newProductForm.productType,
      condition: newProductForm.condition,
      warranty: newProductForm.warranty,
      ...(newProductForm.imageUrl ? { images: [newProductForm.imageUrl] } : {}),
    });

    if (res.success && res.product) {
      setProductsList([res.product, ...productsList]);
      showToast("Product Created", `${res.product.name} added to catalog.`, "success");
      setIsAddModalOpen(false);
      setNewProductForm({
        name: "",
        brand: "",
        category: "smartphones",
        price: "",
        originalPrice: "",
        productType: "new",
        condition: "Brand New" as ProductCondition,
        stock: "15",
        warranty: "1 Year Official Warranty",
        imageUrl: "",
      });
      resetAddImageState();
    } else {
      showToast("Create Failed", res.message || "Failed to create product.", "warning");
    }
  };

  // Handle Edit Product
  const handleSaveEdit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingProduct) return;
    if (isUploadingEditImage) {
      showToast("Upload In Progress", "Please wait for the replacement image upload to finish.", "info");
      return;
    }

    const res = await updateAdminProduct(editingProduct.slug || editingProduct.id, {
      name: editingProduct.name,
      brand: editingProduct.brand,
      price: editingProduct.price,
      originalPrice: editingProduct.originalPrice,
      stock: editingProduct.stock,
      category: editingProduct.category,
      condition: editingProduct.condition,
      warranty: editingProduct.warranty,
      images: editingProduct.images,
    });

    if (res.success && res.product) {
      setProductsList((prev) =>
        prev.map((p) => (p.id === editingProduct.id ? res.product! : p))
      );
      showToast("Product Updated", `${editingProduct.name} saved to MongoDB.`, "success");
      setEditingProduct(null);
      resetEditImageState();
    } else {
      showToast("Update Failed", res.message || "Could not save product changes. Please try again.", "warning");
    }
  };

  // Handle Delete Product
  const handleConfirmDelete = async () => {
    if (!deletingProductId) return;
    const prod = productsList.find((p) => p.id === deletingProductId);

    const res = await deleteAdminProduct(prod?.slug || deletingProductId);
    if (res.success) {
      setProductsList((prev) => prev.filter((p) => p.id !== deletingProductId));
      showToast("Product Removed", `${prod?.name || "Product"} deleted from store.`, "info");
    } else {
      showToast("Cannot Delete", res.message || "Could not delete product.", "warning");
    }
    setDeletingProductId(null);
  };

  return (
    <div className="space-y-6">
      {/* Top Controls */}
      <div className="rounded-3xl bg-white border border-natural-beige p-5 sm:p-6 shadow-xs flex flex-col md:flex-row md:items-center justify-between gap-4">
        {/* Search & Filters */}
        <div className="flex flex-wrap items-center gap-3 flex-1">
          <div className="relative min-w-[220px] sm:min-w-[280px]">
            <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-coffee-brown/40" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search by name or brand..."
              className="w-full rounded-2xl border border-natural-beige pl-10 pr-4 py-2 text-xs sm:text-sm text-coffee-brown bg-warm-ivory/30 focus:border-olive-green focus:bg-white focus:outline-none transition-colors"
            />
          </div>

          {/* Category Filter */}
          <select
            value={selectedCategory}
            onChange={(e) => setSelectedCategory(e.target.value)}
            className="rounded-2xl border border-natural-beige px-3.5 py-2 text-xs text-coffee-brown bg-warm-ivory/30 focus:border-olive-green focus:bg-white focus:outline-none transition-colors"
          >
            {categories.map((cat) => (
              <option key={cat} value={cat}>
                {cat === "all" ? "All Categories" : cat}
              </option>
            ))}
          </select>

          {/* Condition Filter */}
          <select
            value={selectedCondition}
            onChange={(e) => setSelectedCondition(e.target.value)}
            className="rounded-2xl border border-natural-beige px-3.5 py-2 text-xs text-coffee-brown bg-warm-ivory/30 focus:border-olive-green focus:bg-white focus:outline-none transition-colors"
          >
            <option value="all">All Conditions</option>
            <option value="new">Brand New Only</option>
            <option value="used">Pre-Owned / Refurbished</option>
          </select>
        </div>

        {/* Add Product Button */}
        <button
          type="button"
          onClick={() => {
            resetAddImageState();
            setIsAddModalOpen(true);
          }}
          className="inline-flex items-center justify-center gap-2 rounded-2xl bg-olive-green hover:bg-olive-dark text-pure-white px-5 py-2.5 font-bold text-xs shadow-sm transition-all cursor-pointer"
        >
          <Plus className="h-4 w-4" />
          <span>Add New Product</span>
        </button>
      </div>

      {/* Products Table */}
      <div className="rounded-3xl bg-white border border-natural-beige overflow-hidden shadow-xs">
        <div className="p-4 sm:p-5 border-b border-natural-beige flex items-center justify-between">
          <span className="text-xs font-bold text-coffee-brown">
            Catalog Inventory ({filteredProducts.length} items)
          </span>
          <span className="text-[11px] text-coffee-brown/60">
            Frontend Demo State (Instant Mutations)
          </span>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs text-coffee-brown">
            <thead>
              <tr className="border-b border-natural-beige bg-warm-ivory/30 text-coffee-brown/60 uppercase font-bold text-[10px] tracking-wider">
                <th className="py-3.5 px-4">Product</th>
                <th className="py-3.5 px-4">Category</th>
                <th className="py-3.5 px-4">Type</th>
                <th className="py-3.5 px-4">Price</th>
                <th className="py-3.5 px-4">Stock</th>
                <th className="py-3.5 px-4 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-natural-beige/40">
              {filteredProducts.length === 0 ? (
                <tr>
                  <td colSpan={6} className="py-12 text-center text-coffee-brown/60">
                    No products matched your filters.
                  </td>
                </tr>
              ) : (
                filteredProducts.map((prod) => (
                  <tr key={prod.id} className="hover:bg-warm-ivory/30 transition-colors">
                    {/* Name & Image */}
                    <td className="py-3.5 px-4">
                      <div className="flex items-center gap-3">
                        <div className="relative h-11 w-11 shrink-0 rounded-xl overflow-hidden bg-warm-ivory/60 border border-natural-beige/60 flex items-center justify-center">
                          {prod.images?.[0] ? (
                            <Image
                              src={prod.images[0]}
                              alt={prod.name}
                              fill
                              sizes="44px"
                              className="object-cover"
                            />
                          ) : (
                            <ImageIcon className="h-4 w-4 text-coffee-brown/40" />
                          )}
                        </div>
                        <div className="min-w-0 max-w-xs">
                          <h4 className="font-bold text-coffee-brown truncate">
                            {prod.name}
                          </h4>
                          <span className="text-[10px] text-coffee-brown/60">
                            Brand: {prod.brand}
                          </span>
                        </div>
                      </div>
                    </td>

                    {/* Category */}
                    <td className="py-3.5 px-4 font-medium text-coffee-brown/80">
                      {prod.category}
                    </td>

                    {/* Type */}
                    <td className="py-3.5 px-4">
                      <span
                        className={`inline-block px-2.5 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-wider ${
                          prod.productType === "new"
                            ? "bg-olive-green/15 text-olive-green"
                            : "bg-terracotta/15 text-terracotta"
                        }`}
                      >
                        {prod.productType === "new" ? "New" : "Used"}
                      </span>
                    </td>

                    {/* Price */}
                    <td className="py-3.5 px-4 font-bold text-coffee-brown">
                      {formatCurrency(prod.price)}
                    </td>

                    {/* Stock */}
                    <td className="py-3.5 px-4">
                      <span
                        className={`inline-flex items-center gap-1 font-semibold ${
                          prod.stock > 5
                            ? "text-olive-green"
                            : prod.stock > 0
                            ? "text-terracotta"
                            : "text-red-600"
                        }`}
                      >
                        {prod.stock > 0 ? `${prod.stock} in stock` : "Out of stock"}
                      </span>
                    </td>

                    {/* Actions */}
                    <td className="py-3.5 px-4 text-right">
                      <div className="inline-flex items-center gap-2">
                        <button
                          type="button"
                          onClick={() => {
                            resetEditImageState();
                            setEditingProduct(prod);
                          }}
                          className="p-1.5 rounded-lg border border-natural-beige text-coffee-brown hover:bg-olive-green hover:text-white transition-colors cursor-pointer"
                          title="Edit Product"
                        >
                          <Edit className="h-3.5 w-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => setDeletingProductId(prod.id)}
                          className="p-1.5 rounded-lg border border-natural-beige text-terracotta hover:bg-terracotta hover:text-white transition-colors cursor-pointer"
                          title="Delete Product"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* ADD PRODUCT MODAL */}
      {isAddModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-coffee-brown/60 backdrop-blur-xs animate-fadeIn">
          <div className="bg-white rounded-3xl border border-natural-beige p-6 sm:p-8 max-w-lg w-full max-h-[90vh] overflow-y-auto shadow-2xl relative">
            <button
              type="button"
              onClick={() => {
                setIsAddModalOpen(false);
                resetAddImageState();
              }}
              className="absolute top-5 right-5 p-1.5 rounded-xl text-coffee-brown/60 hover:text-coffee-brown hover:bg-warm-ivory"
            >
              <X className="h-5 w-5" />
            </button>

            <h3 className="text-lg font-bold text-coffee-brown pb-2 border-b border-natural-beige">
              Add New Electronics Device
            </h3>

            <form onSubmit={handleAddProduct} className="mt-4 space-y-3.5 text-xs">
              {/* Product Image Upload & Preview */}
              <div>
                <label className="block font-bold text-coffee-brown mb-1.5">
                  Product Image (JPG, PNG, WebP • Max 5 MB)
                </label>
                <div className="rounded-2xl border border-natural-beige bg-warm-ivory/40 p-3 flex items-center gap-3.5">
                  <div className="relative h-16 w-16 shrink-0 rounded-xl overflow-hidden bg-white border border-natural-beige flex items-center justify-center">
                    {addPreviewUrl || newProductForm.imageUrl ? (
                      <img
                        src={addPreviewUrl || newProductForm.imageUrl}
                        alt="Product preview"
                        className="h-full w-full object-contain p-1"
                      />
                    ) : (
                      <ImageIcon className="h-6 w-6 text-coffee-brown/35" />
                    )}
                    {isUploadingAddImage && (
                      <div className="absolute inset-0 bg-white/80 flex items-center justify-center">
                        <Loader2 className="h-5 w-5 text-olive-green animate-spin" />
                      </div>
                    )}
                  </div>

                  <div className="flex-1 min-w-0 space-y-1.5">
                    <input
                      ref={addFileInputRef}
                      type="file"
                      accept="image/jpeg,image/png,image/webp"
                      onChange={handleAddImageSelect}
                      className="hidden"
                      id="add-product-image-input"
                    />
                    <div className="flex flex-wrap items-center gap-2">
                      <label
                        htmlFor="add-product-image-input"
                        className={`inline-flex items-center gap-1.5 rounded-xl px-3 py-1.5 font-bold text-[11px] transition-colors cursor-pointer ${
                          isUploadingAddImage
                            ? "bg-natural-beige text-coffee-brown/60 pointer-events-none"
                            : "bg-olive-green hover:bg-olive-dark text-pure-white"
                        }`}
                      >
                        <Upload className="h-3.5 w-3.5" />
                        <span>
                          {isUploadingAddImage
                            ? "Uploading..."
                            : newProductForm.imageUrl
                            ? "Replace Image"
                            : "Upload Image"}
                        </span>
                      </label>

                      {newProductForm.imageUrl && !isUploadingAddImage && (
                        <button
                          type="button"
                          onClick={() => {
                            setNewProductForm((prev) => ({ ...prev, imageUrl: "" }));
                            resetAddImageState();
                          }}
                          className="rounded-xl border border-natural-beige px-2.5 py-1.5 text-[11px] font-semibold text-coffee-brown hover:bg-white cursor-pointer"
                        >
                          Remove
                        </button>
                      )}
                    </div>

                    {addImageError ? (
                      <p className="text-[11px] text-terracotta font-medium">{addImageError}</p>
                    ) : newProductForm.imageUrl ? (
                      <p className="text-[11px] text-olive-green font-semibold">
                        Uploaded to Cloudinary successfully.
                      </p>
                    ) : (
                      <p className="text-[11px] text-coffee-brown/60">
                        Optional. Default catalog placeholder is used if left empty.
                      </p>
                    )}
                  </div>
                </div>
              </div>
              <div>
                <label className="block font-bold text-coffee-brown mb-1">
                  Product Name *
                </label>
                <input
                  type="text"
                  required
                  value={newProductForm.name}
                  onChange={(e) => setNewProductForm({ ...newProductForm, name: e.target.value })}
                  placeholder="e.g. Nexus Pro Wireless Earbuds"
                  className="w-full rounded-xl border border-natural-beige px-3 py-2 text-coffee-brown focus:border-olive-green focus:outline-none"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-bold text-coffee-brown mb-1">
                    Brand *
                  </label>
                  <input
                    type="text"
                    required
                    value={newProductForm.brand}
                    onChange={(e) => setNewProductForm({ ...newProductForm, brand: e.target.value })}
                    placeholder="e.g. Nexus"
                    className="w-full rounded-xl border border-natural-beige px-3 py-2 text-coffee-brown focus:border-olive-green focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block font-bold text-coffee-brown mb-1">
                    Category *
                  </label>
                  <select
                    value={newProductForm.category}
                    onChange={(e) => setNewProductForm({ ...newProductForm, category: e.target.value })}
                    className="w-full rounded-xl border border-natural-beige px-3 py-2 text-coffee-brown focus:border-olive-green focus:outline-none"
                  >
                    {defaultCategories.map((c) => (
                      <option key={c.slug} value={c.slug}>
                        {c.name}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-3 gap-3">
                <div>
                  <label className="block font-bold text-coffee-brown mb-1">
                    Price (₹) *
                  </label>
                  <input
                    type="number"
                    required
                    value={newProductForm.price}
                    onChange={(e) => setNewProductForm({ ...newProductForm, price: e.target.value })}
                    placeholder="4999"
                    className="w-full rounded-xl border border-natural-beige px-3 py-2 text-coffee-brown focus:border-olive-green focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block font-bold text-coffee-brown mb-1">
                    Original (₹)
                  </label>
                  <input
                    type="number"
                    value={newProductForm.originalPrice}
                    onChange={(e) => setNewProductForm({ ...newProductForm, originalPrice: e.target.value })}
                    placeholder="6999"
                    className="w-full rounded-xl border border-natural-beige px-3 py-2 text-coffee-brown focus:border-olive-green focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block font-bold text-coffee-brown mb-1">
                    Stock Units
                  </label>
                  <input
                    type="number"
                    value={newProductForm.stock}
                    onChange={(e) => setNewProductForm({ ...newProductForm, stock: e.target.value })}
                    placeholder="15"
                    className="w-full rounded-xl border border-natural-beige px-3 py-2 text-coffee-brown focus:border-olive-green focus:outline-none"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-bold text-coffee-brown mb-1">
                    Condition Type
                  </label>
                    <select
                      value={newProductForm.productType}
                      onChange={(e) =>
                        setNewProductForm({
                          ...newProductForm,
                          productType: e.target.value as "new" | "used",
                          condition: (e.target.value === "new" ? "Brand New" : "Refurbished") as ProductCondition,
                        })
                      }
                      className="w-full rounded-xl border border-natural-beige px-3 py-2 text-coffee-brown focus:border-olive-green focus:outline-none"
                    >
                    <option value="new">Brand New</option>
                    <option value="used">Pre-Owned / Refurbished</option>
                  </select>
                </div>
                <div>
                  <label className="block font-bold text-coffee-brown mb-1">
                    Warranty Term
                  </label>
                  <input
                    type="text"
                    value={newProductForm.warranty}
                    onChange={(e) => setNewProductForm({ ...newProductForm, warranty: e.target.value })}
                    className="w-full rounded-xl border border-natural-beige px-3 py-2 text-coffee-brown focus:border-olive-green focus:outline-none"
                  />
                </div>
              </div>

              <div className="pt-4 flex justify-end gap-2.5">
                <button
                  type="button"
                  onClick={() => {
                    setIsAddModalOpen(false);
                    resetAddImageState();
                  }}
                  className="px-4 py-2 rounded-xl border border-natural-beige text-coffee-brown font-semibold hover:bg-warm-ivory"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={isUploadingAddImage}
                  className="px-5 py-2 rounded-xl bg-olive-green text-pure-white font-bold hover:bg-olive-dark shadow-xs disabled:opacity-50"
                >
                  {isUploadingAddImage ? "Uploading Image..." : "Save Product"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* EDIT PRODUCT MODAL */}
      {editingProduct && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-coffee-brown/60 backdrop-blur-xs animate-fadeIn">
          <div className="bg-white rounded-3xl border border-natural-beige p-6 sm:p-8 max-w-md w-full max-h-[90vh] overflow-y-auto shadow-2xl relative">
            <button
              type="button"
              onClick={() => {
                setEditingProduct(null);
                resetEditImageState();
              }}
              className="absolute top-5 right-5 p-1.5 rounded-xl text-coffee-brown/60 hover:text-coffee-brown hover:bg-warm-ivory"
            >
              <X className="h-5 w-5" />
            </button>

            <h3 className="text-lg font-bold text-coffee-brown pb-2 border-b border-natural-beige">
              Quick Edit: {editingProduct.name}
            </h3>

            <form onSubmit={handleSaveEdit} className="mt-4 space-y-3.5 text-xs">
              {/* Product Image Preview & Replace */}
              <div>
                <label className="block font-bold text-coffee-brown mb-1.5">
                  Product Image
                </label>
                <div className="rounded-2xl border border-natural-beige bg-warm-ivory/40 p-3 flex items-center gap-3.5">
                  <div className="relative h-16 w-16 shrink-0 rounded-xl overflow-hidden bg-white border border-natural-beige flex items-center justify-center">
                    {editPreviewUrl || editingProduct.images?.[0] ? (
                      <img
                        src={editPreviewUrl || editingProduct.images[0]}
                        alt={editingProduct.name}
                        className="h-full w-full object-contain p-1"
                      />
                    ) : (
                      <ImageIcon className="h-6 w-6 text-coffee-brown/35" />
                    )}
                    {isUploadingEditImage && (
                      <div className="absolute inset-0 bg-white/80 flex items-center justify-center">
                        <Loader2 className="h-5 w-5 text-olive-green animate-spin" />
                      </div>
                    )}
                  </div>

                  <div className="flex-1 min-w-0 space-y-1.5">
                    <input
                      ref={editFileInputRef}
                      type="file"
                      accept="image/jpeg,image/png,image/webp"
                      onChange={handleEditImageSelect}
                      className="hidden"
                      id="edit-product-image-input"
                    />
                    <label
                      htmlFor="edit-product-image-input"
                      className={`inline-flex items-center gap-1.5 rounded-xl px-3 py-1.5 font-bold text-[11px] transition-colors cursor-pointer ${
                        isUploadingEditImage
                          ? "bg-natural-beige text-coffee-brown/60 pointer-events-none"
                          : "bg-olive-green hover:bg-olive-dark text-pure-white"
                      }`}
                    >
                      <RefreshCw className="h-3.5 w-3.5" />
                      <span>{isUploadingEditImage ? "Uploading..." : "Replace Image"}</span>
                    </label>

                    {editImageError ? (
                      <p className="text-[11px] text-terracotta font-medium">{editImageError}</p>
                    ) : (
                      <p className="text-[11px] text-coffee-brown/60">
                        JPG, PNG, or WebP up to 5 MB. Click Update to save changes.
                      </p>
                    )}
                  </div>
                </div>
              </div>
              <div>
                <label className="block font-bold text-coffee-brown mb-1">
                  Product Name
                </label>
                <input
                  type="text"
                  required
                  value={editingProduct.name}
                  onChange={(e) => setEditingProduct({ ...editingProduct, name: e.target.value })}
                  className="w-full rounded-xl border border-natural-beige px-3 py-2 text-coffee-brown focus:border-olive-green focus:outline-none"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-bold text-coffee-brown mb-1">
                    Selling Price (₹)
                  </label>
                  <input
                    type="number"
                    required
                    value={editingProduct.price}
                    onChange={(e) =>
                      setEditingProduct({
                        ...editingProduct,
                        price: parseInt(e.target.value, 10) || 0,
                      })
                    }
                    className="w-full rounded-xl border border-natural-beige px-3 py-2 text-coffee-brown focus:border-olive-green focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block font-bold text-coffee-brown mb-1">
                    Stock Quantity
                  </label>
                  <input
                    type="number"
                    required
                    value={editingProduct.stock}
                    onChange={(e) =>
                      setEditingProduct({
                        ...editingProduct,
                        stock: parseInt(e.target.value, 10) || 0,
                      })
                    }
                    className="w-full rounded-xl border border-natural-beige px-3 py-2 text-coffee-brown focus:border-olive-green focus:outline-none"
                  />
                </div>
              </div>

              <div className="pt-4 flex justify-end gap-2.5">
                <button
                  type="button"
                  onClick={() => {
                    setEditingProduct(null);
                    resetEditImageState();
                  }}
                  className="px-4 py-2 rounded-xl border border-natural-beige text-coffee-brown font-semibold hover:bg-warm-ivory"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={isUploadingEditImage}
                  className="px-5 py-2 rounded-xl bg-olive-green text-pure-white font-bold hover:bg-olive-dark shadow-xs disabled:opacity-50"
                >
                  {isUploadingEditImage ? "Uploading Image..." : "Update"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* DELETE CONFIRMATION MODAL */}
      {deletingProductId && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-coffee-brown/60 backdrop-blur-xs animate-fadeIn">
          <div className="bg-white rounded-3xl border border-natural-beige p-6 max-w-sm w-full shadow-2xl text-center">
            <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-terracotta/15 text-terracotta mb-3">
              <AlertCircle className="h-6 w-6" />
            </div>
            <h4 className="text-base font-bold text-coffee-brown">
              Delete Product?
            </h4>
            <p className="mt-1 text-xs text-coffee-brown/70">
              This demo product will be removed from your active table view immediately.
            </p>
            <div className="mt-5 flex justify-center gap-3">
              <button
                type="button"
                onClick={() => setDeletingProductId(null)}
                className="px-4 py-2 rounded-xl border border-natural-beige text-xs font-semibold text-coffee-brown hover:bg-warm-ivory"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleConfirmDelete}
                className="px-4 py-2 rounded-xl bg-terracotta text-xs font-bold text-pure-white hover:bg-terracotta/90"
              >
                Confirm Delete
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
