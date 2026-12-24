import React from "react";
import Link from "next/link";
import { ArrowRight } from "lucide-react";
import Badge from "./Badge";

interface SectionHeadingProps {
  title: string;
  subtitle?: string;
  badge?: string;
  action?: {
    label: string;
    href: string;
  };
  centered?: boolean;
  className?: string;
}

export default function SectionHeading({
  title,
  subtitle,
  badge,
  action,
  centered = false,
  className = "",
}: SectionHeadingProps) {
  return (
    <div
      className={`flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-8 ${
        centered ? "text-center items-center" : ""
      } ${className}`}
    >
      <div className={centered ? "max-w-2xl mx-auto" : "max-w-2xl"}>
        {badge && (
          <div className="mb-2">
            <Badge variant="neutral" size="sm">
              {badge}
            </Badge>
          </div>
        )}
        <h2 className="text-2xl sm:text-3xl font-bold tracking-tight text-coffee-brown">
          {title}
        </h2>
        {subtitle && (
          <p className="mt-2 text-sm sm:text-base text-coffee-brown/70 leading-relaxed">
            {subtitle}
          </p>
        )}
      </div>

      {action && !centered && (
        <Link
          href={action.href}
          className="inline-flex items-center gap-1.5 text-sm font-semibold text-olive-green hover:text-olive-dark group transition-colors self-start sm:self-auto shrink-0"
        >
          <span>{action.label}</span>
          <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-1" />
        </Link>
      )}
    </div>
  );
}
