"use client";

import React from "react";
import Link from "next/link";
import Image from "next/image";
import { Category } from "@/types/category.types";
import { 
  Smartphone, 
  Headphones, 
  Watch, 
  Cable, 
  BatteryCharging, 
  Laptop, 
  Tablet, 
  Speaker, 
  Gamepad2, 
  Cpu, 
  HardDrive,
  Lightbulb,
  Wifi,
  Home,
  Camera,
  MousePointer,
  ArrowRight
} from "lucide-react";

interface CategoryCardProps {
  category: Category;
  className?: string;
}

const iconMap: Record<string, React.ElementType> = {
  smartphones: Smartphone,
  headphones: Headphones,
  earphones: Headphones,
  "smart-watches": Watch,
  "chargers-cables": Cable,
  "data-cables": Cable,
  chargers: BatteryCharging,
  "power-banks": BatteryCharging,
  laptops: Laptop,
  tablets: Tablet,
  "bluetooth-speakers": Speaker,
  "speakers-soundbars": Speaker,
  speakers: Speaker,
  "gaming-accessories": Gamepad2,
  "computer-accessories": HardDrive,
  "led-lights-bulbs": Lightbulb,
  lighting: Lightbulb,
  "wifi-routers": Wifi,
  wifi: Wifi,
  "home-electronics": Home,
  home: Home,
  "cctv-cameras": Camera,
  camera: Camera,
  "keyboards-mice": MousePointer,
};

export default function CategoryCard({
  category,
  className = "",
}: CategoryCardProps) {
  const IconComponent =
    (category.slug && iconMap[category.slug]) ||
    (category.icon && iconMap[category.icon]) ||
    Cpu;

  return (
    <Link
      href={`/products?category=${category.slug}`}
      className={`group relative flex flex-col justify-between overflow-hidden rounded-2xl bg-white border border-slate-200 p-3 sm:p-4 text-left transition-all duration-300 hover:shadow-xl hover:shadow-blue-500/10 hover:border-blue-500 hover:-translate-y-1.5 cursor-pointer ${className}`}
    >
      {/* Category Image Container */}
      <div className="relative aspect-4/3 w-full overflow-hidden rounded-xl bg-slate-50 mb-3 border border-slate-100">
        {category.image ? (
          <Image
            src={category.image}
            alt={category.name}
            fill
            sizes="(max-width: 640px) 50vw, (max-width: 1024px) 33vw, 200px"
            className="object-cover transition-transform duration-500 group-hover:scale-108"
          />
        ) : (
          <div className="flex h-full w-full items-center justify-center bg-blue-50">
            <IconComponent className="h-10 w-10 text-blue-600/60" />
          </div>
        )}

        {/* Floating Category Icon Badge */}
        <div className="absolute top-2 left-2 flex h-8 w-8 items-center justify-center rounded-lg bg-white/95 text-slate-700 shadow-sm backdrop-blur-xs transition-colors duration-200 group-hover:bg-blue-600 group-hover:text-white">
          <IconComponent className="h-4 w-4" />
        </div>

        {/* Item Count Tag */}
        {category.itemCount !== undefined && (
          <span className="absolute bottom-2 right-2 rounded-md bg-slate-900/85 px-2 py-0.5 text-[10px] font-bold text-white backdrop-blur-xs">
            {category.itemCount} items
          </span>
        )}
      </div>

      {/* Title & Arrow */}
      <div className="flex items-center justify-between gap-1 pt-1">
        <div>
          <h3 className="text-xs sm:text-sm font-bold text-slate-800 group-hover:text-blue-600 transition-colors line-clamp-1">
            {category.name}
          </h3>
          <p className="text-[10px] sm:text-[11px] text-slate-500 line-clamp-1 mt-0.5">
            {category.description || "Explore curated devices"}
          </p>
        </div>

        <div className="flex h-6 w-6 items-center justify-center rounded-full bg-slate-100 text-slate-400 transition-all duration-200 group-hover:bg-blue-600 group-hover:text-white shrink-0">
          <ArrowRight className="h-3 w-3" />
        </div>
      </div>
    </Link>
  );
}
