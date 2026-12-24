import React from "react";
import { LucideIcon, TrendingUp, TrendingDown } from "lucide-react";

interface StatCardProps {
  title: string;
  value: string;
  change?: number; // e.g. 14.8
  changeLabel?: string; // e.g. "vs last month"
  icon: LucideIcon;
  variant?: "olive" | "terracotta" | "sage" | "coffee";
}

export default function StatCard({
  title,
  value,
  change,
  changeLabel = "vs last month",
  icon: Icon,
  variant = "olive",
}: StatCardProps) {
  const isPositive = change !== undefined ? change >= 0 : true;

  const variantStyles = {
    olive: "bg-olive-green text-pure-white",
    terracotta: "bg-terracotta text-pure-white",
    sage: "bg-sage-green text-coffee-brown",
    coffee: "bg-coffee-brown text-warm-ivory",
  };

  return (
    <div className="rounded-3xl bg-white border border-natural-beige p-5 sm:p-6 shadow-xs flex flex-col justify-between">
      <div className="flex items-center justify-between">
        <span className="text-xs font-bold uppercase tracking-wider text-coffee-brown/60">
          {title}
        </span>
        <div className={`p-2.5 rounded-2xl ${variantStyles[variant]}`}>
          <Icon className="h-5 w-5" />
        </div>
      </div>

      <div className="mt-4">
        <div className="text-2xl sm:text-3xl font-extrabold text-coffee-brown tracking-tight">
          {value}
        </div>

        {change !== undefined && (
          <div className="mt-2 flex items-center gap-1.5 text-xs">
            <span
              className={`inline-flex items-center gap-0.5 px-2 py-0.5 rounded-full font-bold ${
                isPositive
                  ? "bg-olive-green/15 text-olive-green"
                  : "bg-terracotta/15 text-terracotta"
              }`}
            >
              {isPositive ? (
                <TrendingUp className="h-3 w-3" />
              ) : (
                <TrendingDown className="h-3 w-3" />
              )}
              <span>{Math.abs(change)}%</span>
            </span>
            <span className="text-coffee-brown/60 text-[11px]">{changeLabel}</span>
          </div>
        )}
      </div>
    </div>
  );
}
