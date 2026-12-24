import React, { Suspense } from "react";
import Link from "next/link";
import { notFound } from "next/navigation";
import { AlertCircle, ArrowLeft, ShoppingBag } from "lucide-react";
import Container from "@/components/common/Container";
import ProductDetailsView from "@/components/products/ProductDetailsView";
import { products as staticProducts } from "@/data/products";
import { getAllProducts, getProductBySlugWithStatus } from "@/services/productService";

interface PageProps {
  params: Promise<{
    slug: string;
  }>;
}

export async function generateStaticParams() {
  return staticProducts.map((product) => ({
    slug: product.slug,
  }));
}

export async function generateMetadata({ params }: PageProps) {
  const { slug } = await params;
  const { product, error } = await getProductBySlugWithStatus(slug);

  if (error) {
    return {
      title: "Unable to Load Product – ElectroMart",
      description: "There was a problem retrieving product details from ElectroMart.",
    };
  }

  if (!product) {
    return {
      title: "Product Not Found – ElectroMart",
      description: "The requested electronic product could not be found in the ElectroMart catalog.",
    };
  }

  return {
    title: `${product.name} – ElectroMart`,
    description: product.description,
  };
}

function ProductDetailLoadingSkeleton() {
  return (
    <div className="flex flex-col gap-8 pb-12 animate-pulse">
      <div className="h-4 w-56 rounded-lg bg-natural-beige/70" />
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-start">
        <div className="lg:col-span-6 aspect-square w-full rounded-2xl bg-white border border-natural-beige" />
        <div className="lg:col-span-6 flex flex-col gap-4">
          <div className="h-4 w-28 rounded-md bg-natural-beige/70" />
          <div className="h-8 w-3/4 rounded-xl bg-natural-beige/80" />
          <div className="h-4 w-1/2 rounded-md bg-natural-beige/60" />
          <div className="h-10 w-44 rounded-xl bg-natural-beige/80 mt-2" />
          <div className="h-20 w-full rounded-xl bg-natural-beige/50 mt-2" />
          <div className="h-12 w-full rounded-xl bg-natural-beige/70 mt-4" />
        </div>
      </div>
    </div>
  );
}

async function ProductDetailLoader({ params }: PageProps) {
  const { slug } = await params;
  const { product, error } = await getProductBySlugWithStatus(slug);

  if (error) {
    return (
      <div className="rounded-3xl bg-white border border-natural-beige p-8 sm:p-12 text-center max-w-xl mx-auto my-8 shadow-xs">
        <div className="mx-auto mb-4 flex h-14 w-14 items-center justify-center rounded-2xl bg-terracotta/15 text-terracotta">
          <AlertCircle className="h-7 w-7" />
        </div>
        <h1 className="text-xl sm:text-2xl font-extrabold text-coffee-brown">
          Unable to Load Product Details
        </h1>
        <p className="mt-2 text-xs sm:text-sm text-coffee-brown/75 leading-relaxed">
          {error}
        </p>
        <div className="mt-6 flex flex-wrap justify-center gap-3">
          <Link
            href={`/products/${encodeURIComponent(slug)}`}
            className="inline-flex items-center gap-2 rounded-2xl bg-olive-green hover:bg-olive-dark text-pure-white px-5 py-2.5 font-bold text-xs shadow-xs transition-colors"
          >
            <span>Try Again</span>
          </Link>
          <Link
            href="/products"
            className="inline-flex items-center gap-2 rounded-2xl border border-natural-beige bg-warm-ivory/40 hover:bg-natural-beige text-coffee-brown px-5 py-2.5 font-bold text-xs transition-colors"
          >
            <ShoppingBag className="h-4 w-4 text-olive-green" />
            <span>Browse All Products</span>
          </Link>
          <Link
            href="/"
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-coffee-brown/70 hover:text-coffee-brown px-3 py-2"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            <span>Home</span>
          </Link>
        </div>
      </div>
    );
  }

  if (!product) {
    notFound();
  }

  const categoryProducts = await getAllProducts({ category: product.category });
  const relatedProducts = categoryProducts
    .filter((p) => p.slug !== product.slug && p.id !== product.id)
    .slice(0, 4);

  return (
    <ProductDetailsView
      product={product}
      relatedProducts={relatedProducts}
    />
  );
}

export default function ProductDetailPage({ params }: PageProps) {
  return (
    <div className="py-6 sm:py-8">
      <Container>
        <Suspense fallback={<ProductDetailLoadingSkeleton />}>
          <ProductDetailLoader params={params} />
        </Suspense>
      </Container>
    </div>
  );
}
