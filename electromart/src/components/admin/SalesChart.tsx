"use client";

import React, { useState } from "react";
import { MonthlySalesData } from "@/types/admin.types";
import { formatCurrency } from "@/utils/formatCurrency";
import { BarChart3, TrendingUp } from "lucide-react";

interface SalesChartProps {
  data: MonthlySalesData[];
}

export default function SalesChart({ data = [] }: SalesChartProps) {
  const [hoveredMonth, setHoveredMonth] = useState<MonthlySalesData | null>(null);

  const hasData = Array.isArray(data) && data.length > 0;
  const activeMonth = hoveredMonth || (hasData ? data[data.length - 1] : null);

  const maxRevenue = hasData ? Math.max(...data.map((d) => d.revenue || 0), 1) : 1;

  const dateRangeLabel = hasData && data.length >= 2
    ? `Gross revenue generated across all processed orders (${data[0].month} – ${data[data.length - 1].month} ${data[data.length - 1].year || ""})`.trim()
    : "Gross revenue generated across all processed orders";

  return (
    <div className="rounded-3xl bg-white border border-natural-beige p-6 sm:p-7 shadow-xs">
      <div className="flex flex-wrap items-center justify-between gap-4 pb-5 border-b border-natural-beige/70">
        <div>
          <div className="flex items-center gap-2">
            <BarChart3 className="h-5 w-5 text-olive-green" />
            <h3 className="text-base font-bold text-coffee-brown">
              Monthly Sales Performance
            </h3>
          </div>
          <p className="text-xs text-coffee-brown/60 mt-0.5">
            {dateRangeLabel}
          </p>
        </div>

        {/* Selected Month Indicator */}
        {activeMonth && (
          <div className="text-right">
            <span className="text-[11px] font-semibold text-coffee-brown/60 block">
              {activeMonth.month} {activeMonth.year ? `${activeMonth.year} ` : ""}Revenue
            </span>
            <span className="text-lg font-extrabold text-olive-green">
              {formatCurrency(activeMonth.revenue || 0)}
            </span>
            <span className="text-[11px] text-coffee-brown/60 block">
              ({activeMonth.orders || 0} {activeMonth.orders === 1 ? "order" : "orders"} fulfilled)
            </span>
          </div>
        )}
      </div>

      {/* Chart Visual Bars */}
      <div className="mt-8 pt-4">
        {!hasData ? (
          <div className="h-52 flex items-center justify-center text-xs text-coffee-brown/60 italic">
            No monthly sales data available yet.
          </div>
        ) : (
          <div 
            className="h-52 flex items-end justify-between gap-2 sm:gap-4 px-2"
            onMouseLeave={() => setHoveredMonth(null)}
          >
            {data.map((item) => {
              const heightPercent = maxRevenue > 0 ? Math.round(((item.revenue || 0) / maxRevenue) * 100) : 0;
              const isSelected = activeMonth ? item.month === activeMonth.month : false;

              return (
                <div
                  key={item.month}
                  className="flex-1 flex flex-col items-center h-full justify-end group cursor-pointer"
                  onMouseEnter={() => setHoveredMonth(item)}
                >
                  {/* Hover/Active label */}
                  <span
                    className={`text-[10px] font-bold mb-1.5 transition-opacity ${
                      isSelected ? "opacity-100 text-olive-green" : "opacity-0 group-hover:opacity-100 text-coffee-brown/70"
                    }`}
                  >
                    ₹{((item.revenue || 0) / 1000).toFixed(0)}k
                  </span>

                  {/* The Bar */}
                  <div className="w-full max-w-[48px] bg-natural-beige/40 rounded-2xl p-1 flex items-end h-full">
                    <div
                      style={{ height: `${Math.max(heightPercent, (item.revenue || 0) > 0 ? 4 : 0)}%` }}
                      className={`w-full rounded-xl transition-all duration-300 ${
                        isSelected
                          ? "bg-olive-green shadow-sm"
                          : "bg-sage-green group-hover:bg-olive-green/80"
                      }`}
                    />
                  </div>

                  {/* X-axis Label */}
                  <span
                    className={`mt-2 text-xs font-semibold ${
                      isSelected ? "text-olive-green font-bold" : "text-coffee-brown/70"
                    }`}
                  >
                    {item.month}
                  </span>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* Chart Footer Note */}
      <div className="mt-6 pt-4 border-t border-natural-beige/70 flex flex-wrap items-center justify-between text-xs text-coffee-brown/70">
        <div className="flex items-center gap-1.5 font-medium">
          <TrendingUp className="h-4 w-4 text-olive-green" />
          <span>Real-time sales tracking across active billing periods</span>
        </div>
        <span className="text-[11px] font-semibold text-olive-green bg-olive-green/10 px-2.5 py-0.5 rounded-full border border-olive-green/20">
          Live MongoDB Analytics
        </span>
      </div>
    </div>
  );
}
