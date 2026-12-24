"use client";

import React from "react";
import Link from "next/link";
import Image from "next/image";
import { ArrowLeftRight, X, Trash2, ArrowRight } from "lucide-react";
import { useStore } from "@/providers/StoreProvider";
import { formatCurrency } from "@/utils/formatCurrency";

export default function ComparisonFloatingBar() {
  const { comparisonList, removeFromCompare, clearCompare, isHydrated } = useStore();

  if (!isHydrated || !comparisonList || comparisonList.length === 0) {
    return null;
  }

  return (
    <div className="fixed bottom-4 left-1/2 -translate-x-1/2 z-40 w-[95%] max-w-4xl animate-in slide-in-from-bottom-5 duration-300">
      <div className="bg-slate-900/95 text-white backdrop-blur-md rounded-2xl p-3 sm:p-4 shadow-2xl border border-blue-500/30 flex flex-col sm:flex-row items-center justify-between gap-3">
        {/* Left: Info & items */}
        <div className="flex items-center gap-3 w-full sm:w-auto overflow-x-auto pb-1 sm:pb-0">
          <div className="flex items-center gap-2 pr-2 border-r border-slate-700 shrink-0">
            <div className="h-9 w-9 rounded-xl bg-blue-600 flex items-center justify-center text-white font-bold">
              <ArrowLeftRight className="h-4 w-4" />
            </div>
            <div className="text-left">
              <p className="text-xs font-bold leading-tight">Compare</p>
              <p className="text-[11px] text-blue-300 font-medium">
                {comparisonList.length} of 4 selected
              </p>
            </div>
          </div>

          {/* Product Previews */}
          <div className="flex items-center gap-2 shrink-0">
            {comparisonList.map((product) => (
              <div
                key={product.id}
                className="relative group flex items-center gap-2 bg-slate-800/90 border border-slate-700/60 rounded-xl p-1.5 pr-2.5 max-w-[160px] shrink-0"
              >
                <div className="relative w-8 h-8 rounded-lg overflow-hidden bg-slate-700 shrink-0">
                  {product.images?.[0] ? (
                    <Image
                      src={product.images[0]}
                      alt={product.name}
                      fill
                      className="object-cover"
                    />
                  ) : (
                    <div className="w-full h-full bg-slate-700 flex items-center justify-center text-[9px] text-slate-300">
                      IMG
                    </div>
                  )}
                </div>
                <div className="min-w-0 text-left">
                  <p className="text-[11px] font-semibold text-slate-100 truncate max-w-[80px]">
                    {product.name}
                  </p>
                  <p className="text-[10px] text-blue-400 font-bold">
                    {formatCurrency(product.price)}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => removeFromCompare(product.id)}
                  aria-label={`Remove ${product.name} from comparison`}
                  className="ml-auto text-slate-400 hover:text-rose-400 transition-colors p-0.5 rounded-full hover:bg-slate-700 cursor-pointer"
                >
                  <X className="h-3 w-3" />
                </button>
              </div>
            ))}
          </div>
        </div>

        {/* Right: Actions */}
        <div className="flex items-center gap-2 w-full sm:w-auto justify-end shrink-0">
          <button
            type="button"
            onClick={clearCompare}
            className="px-3 py-2 text-xs font-semibold text-slate-300 hover:text-rose-300 hover:bg-slate-800/80 rounded-xl transition-colors cursor-pointer flex items-center gap-1.5"
          >
            <Trash2 className="h-3.5 w-3.5" />
            <span className="hidden sm:inline">Clear</span>
          </button>

          <Link
            href="/compare"
            className="flex-1 sm:flex-initial inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-500 text-white font-bold text-xs sm:text-sm shadow-lg shadow-blue-600/30 active:scale-95 transition-all"
          >
            <span>Compare Now</span>
            <ArrowRight className="h-4 w-4" />
          </Link>
        </div>
      </div>
    </div>
  );
}
