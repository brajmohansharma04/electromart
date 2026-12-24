"use client";

import React, { useSyncExternalStore } from "react";
import { Sun, Moon } from "lucide-react";
import { useTheme } from "@/providers/ThemeProvider";

const emptySubscribe = () => () => {};

export interface ToggleThemeProps {
  /**
   * Theme transition animation variant:
   * - "circle-spread": Circular wave expanding from button origin (Preferred)
   * - "swipe": Left-to-right wipe transition
   * - "ripple": Concentric radial pulse
   * - "morph": Icon morphing and fade
   */
  animationVariant?: "circle-spread" | "swipe" | "ripple" | "morph";
  className?: string;
  showLabel?: boolean;
  size?: "sm" | "md" | "lg";
}

export default function ToggleTheme({
  animationVariant = "circle-spread",
  className = "",
  showLabel = false,
  size = "md",
}: ToggleThemeProps) {
  const { theme, isDark, toggleTheme, isHydrated } = useTheme();
  const mounted = useSyncExternalStore(
    emptySubscribe,
    () => true,
    () => false
  );

  const handleClick = (e: React.MouseEvent<HTMLButtonElement>) => {
    toggleTheme(e, animationVariant);
  };

  // Determine size classes
  const sizeClasses = {
    sm: "h-8 w-8 text-xs",
    md: "h-10 w-10 text-sm",
    lg: "h-11 w-11 text-base",
  }[size];

  const iconSizes = {
    sm: "h-4 w-4",
    md: "h-5 w-5",
    lg: "h-6 w-6",
  }[size];

  // Before hydration, render neutral placeholder to prevent mismatch
  if (!mounted || !isHydrated) {
    return (
      <button
        type="button"
        aria-label="Toggle Theme"
        disabled
        className={`relative inline-flex items-center justify-center rounded-xl bg-coffee-light/50 text-warm-ivory/60 transition-colors ${sizeClasses} ${className}`}
      >
        <span className="sr-only">Toggle theme</span>
        <Moon className={`${iconSizes} opacity-40`} />
      </button>
    );
  }

  return (
    <button
      type="button"
      onClick={handleClick}
      aria-label={isDark ? "Switch to Light Mode" : "Switch to Dark Mode"}
      title={isDark ? "Switch to Light Mode" : "Switch to Dark Mode"}
      className={`group relative inline-flex items-center justify-center rounded-xl 
        border transition-all duration-200 ease-out cursor-pointer select-none
        hover:-translate-y-[2px] hover:scale-105 active:scale-95 active:translate-y-0
        focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#FACC15]
        ${
          isDark
            ? "border-[#FACC15]/40 bg-[#FACC15]/10 text-[#FACC15] hover:bg-[#FACC15]/20 hover:border-[#FACC15] hover:shadow-[0_0_20px_rgba(250,204,21,0.55)]"
            : "border-coffee-light/80 bg-coffee-light/60 text-warm-ivory hover:bg-coffee-light hover:text-pure-white hover:border-[#FACC15]/50 hover:shadow-[0_0_16px_rgba(250,204,21,0.35)]"
        }
        ${sizeClasses} ${className}`}
    >
      <span className="sr-only">
        {isDark ? "Switch to Light Theme" : "Switch to Dark Theme"}
      </span>

      {/* Moon Icon (Visible in Light mode, prompt to switch to Dark mode) */}
      <Moon
        className={`${iconSizes} transition-all duration-300 ease-in-out absolute
          ${
            isDark
              ? "-rotate-90 scale-0 opacity-0 pointer-events-none"
              : "rotate-0 scale-100 opacity-100 text-warm-ivory group-hover:text-[#FACC15] group-hover:drop-shadow-[0_0_6px_rgba(250,204,21,0.5)]"
          }`}
      />

      {/* Sun Icon (Visible in Dark mode, yellow/golden #FACC15, prompt to switch to Light mode) */}
      <Sun
        className={`${iconSizes} transition-all duration-300 ease-in-out absolute
          ${
            isDark
              ? "rotate-0 scale-100 opacity-100 text-[#FACC15] drop-shadow-[0_0_8px_rgba(250,204,21,0.7)]"
              : "rotate-90 scale-0 opacity-0 pointer-events-none"
          }`}
      />

      {showLabel && (
        <span className={`ml-2 text-xs font-semibold ${isDark ? "text-[#FACC15]" : "text-warm-ivory"}`}>
          {isDark ? "Dark" : "Light"}
        </span>
      )}
    </button>
  );
}
