import React from "react";

export type BadgeVariant = "new" | "used" | "sale" | "neutral" | "outline";
export type BadgeSize = "sm" | "md";

interface BadgeProps {
  children: React.ReactNode;
  variant?: BadgeVariant;
  size?: BadgeSize;
  className?: string;
}

const variantStyles: Record<BadgeVariant, string> = {
  new: "bg-blue-600 text-white font-bold",
  used: "bg-slate-900 text-sky-300 font-bold border border-slate-700",
  sale: "bg-rose-500 text-white font-black",
  neutral: "bg-blue-50 text-blue-700 font-bold border border-blue-200",
  outline: "border border-blue-300 text-blue-600 font-medium bg-transparent",
};

const sizeStyles: Record<BadgeSize, string> = {
  sm: "px-2 py-0.5 text-[10px] tracking-wide rounded-md",
  md: "px-2.5 py-1 text-xs tracking-wide rounded-lg",
};

export default function Badge({
  children,
  variant = "neutral",
  size = "md",
  className = "",
}: BadgeProps) {
  return (
    <span
      className={`inline-flex items-center justify-center uppercase select-none transition-colors ${variantStyles[variant]} ${sizeStyles[size]} ${className}`}
    >
      {children}
    </span>
  );
}
