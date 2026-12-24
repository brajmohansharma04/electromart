import React from "react";
import Link from "next/link";
import { ChevronRight, Home } from "lucide-react";

export interface BreadcrumbItem {
  label: string;
  href?: string;
}

interface BreadcrumbsProps {
  items: BreadcrumbItem[];
  className?: string;
}

export default function Breadcrumbs({ items, className = "" }: BreadcrumbsProps) {
  return (
    <nav
      aria-label="Breadcrumb"
      className={`flex items-center text-xs text-coffee-brown/70 overflow-x-auto whitespace-nowrap py-2 ${className}`}
    >
      <Link
        href="/"
        className="inline-flex items-center gap-1 hover:text-olive-green transition-colors"
      >
        <Home className="h-3.5 w-3.5 text-coffee-brown/60" />
        <span>Home</span>
      </Link>

      {items.map((item, index) => {
        const isLast = index === items.length - 1;
        return (
          <React.Fragment key={`${item.label}-${index}`}>
            <ChevronRight className="h-3.5 w-3.5 mx-1.5 text-coffee-brown/40 shrink-0" />
            {item.href && !isLast ? (
              <Link
                href={item.href}
                className="hover:text-olive-green transition-colors"
              >
                {item.label}
              </Link>
            ) : (
              <span className={`font-semibold ${isLast ? "text-coffee-brown truncate max-w-[200px] sm:max-w-xs" : ""}`}>
                {item.label}
              </span>
            )}
          </React.Fragment>
        );
      })}
    </nav>
  );
}
