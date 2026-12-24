import React from "react";
import { CategorySalesData } from "@/types/admin.types";
import { formatCurrency } from "@/utils/formatCurrency";
import { PieChart } from "lucide-react";

interface CategoryBreakdownProps {
  data: CategorySalesData[];
}

export default function CategoryBreakdown({ data = [] }: CategoryBreakdownProps) {
  const barColors = [
    "bg-olive-green",
    "bg-sage-green",
    "bg-terracotta",
    "bg-coffee-brown",
    "bg-amber-600",
    "bg-stone-500",
  ];

  const hasData = Array.isArray(data) && data.length > 0;
  const topCategory = hasData
    ? [...data].sort((a, b) => (b.revenue || 0) - (a.revenue || 0) || (b.salesCount || 0) - (a.salesCount || 0))[0]
    : null;
  const totalUnits = hasData
    ? data.reduce((sum, item) => sum + (item.salesCount || 0), 0)
    : 0;

  return (
    <div className="rounded-3xl bg-white border border-natural-beige p-6 sm:p-7 shadow-xs">
      <div className="flex items-center gap-2 pb-5 border-b border-natural-beige/70">
        <PieChart className="h-5 w-5 text-olive-green" />
        <div>
          <h3 className="text-base font-bold text-coffee-brown">
            Category Share Breakdown
          </h3>
          <p className="text-xs text-coffee-brown/60">
            Revenue and volume distribution across product families
          </p>
        </div>
      </div>

      <div className="mt-5 space-y-4">
        {!hasData ? (
          <div className="py-8 text-center text-xs text-coffee-brown/60 italic">
            No category breakdown data available.
          </div>
        ) : (
          data.map((cat, idx) => (
            <div key={cat.category} className="space-y-1.5">
              <div className="flex items-center justify-between text-xs">
                <span className="font-bold text-coffee-brown">
                  {cat.category}
                </span>
                <div className="flex items-center gap-2">
                  <span className="text-coffee-brown/60">
                    {cat.salesCount || 0} {(cat.salesCount || 0) === 1 ? "unit" : "units"}
                  </span>
                  <span className="font-bold text-coffee-brown">
                    {formatCurrency(cat.revenue || 0)}
                  </span>
                  <span className="font-extrabold text-olive-green min-w-[36px] text-right">
                    {cat.percentage || 0}%
                  </span>
                </div>
              </div>

              {/* Progress track */}
              <div className="h-2.5 w-full bg-natural-beige/40 rounded-full overflow-hidden">
                <div
                  style={{ width: `${Math.min(cat.percentage || 0, 100)}%` }}
                  className={`h-full rounded-full transition-all duration-300 ${barColors[idx % barColors.length]}`}
                />
              </div>
            </div>
          ))
        )}
      </div>

      <div className="mt-6 pt-4 border-t border-natural-beige/70 flex items-center justify-between text-xs text-coffee-brown/60">
        <span>
          {topCategory && topCategory.revenue > 0
            ? `Top Category: ${topCategory.category} (${topCategory.percentage}%)`
            : "No category sales recorded yet"}
        </span>
        <span>
          {totalUnits > 0
            ? `Based on ${totalUnits} total unit${totalUnits === 1 ? "" : "s"} sold`
            : `${data?.length || 0} categories tracked`}
        </span>
      </div>
    </div>
  );
}
