"use client";

import React, { createContext, useContext, useEffect, useState, useCallback, useSyncExternalStore } from "react";

const emptySubscribe = () => () => {};

export type Theme = "light" | "dark";

export interface ThemeContextType {
  theme: Theme;
  isDark: boolean;
  toggleTheme: (event?: React.MouseEvent | MouseEvent, variant?: "circle-spread" | "swipe" | "ripple" | "morph") => void;
  setTheme: (theme: Theme) => void;
  isHydrated: boolean;
}

const ThemeContext = createContext<ThemeContextType | undefined>(undefined);

const STORAGE_KEY = "electromart_theme";

export function ThemeProvider({ children }: { children: React.ReactNode }) {
  const [theme, setThemeState] = useState<Theme>("light");
  const isHydrated = useSyncExternalStore(
    emptySubscribe,
    () => true,
    () => false
  );

  const applyThemeToDom = useCallback((targetTheme: Theme) => {
    if (typeof document === "undefined") return;
    const root = document.documentElement;
    if (targetTheme === "dark") {
      root.classList.add("dark");
      root.setAttribute("data-theme", "dark");
    } else {
      root.classList.remove("dark");
      root.setAttribute("data-theme", "light");
    }
  }, []);

  // Initialize theme from DOM (set by anti-FOUC script) or localStorage
  useEffect(() => {
    const frameId = requestAnimationFrame(() => {
      try {
        const savedTheme = localStorage.getItem(STORAGE_KEY) as Theme | null;
        const htmlHasDark = document.documentElement.classList.contains("dark");

        const initialTheme: Theme = savedTheme
          ? savedTheme
          : htmlHasDark
            ? "dark"
            : window.matchMedia("(prefers-color-scheme: dark)").matches
              ? "dark"
              : "light";

        setThemeState(initialTheme);
        applyThemeToDom(initialTheme);
      } catch {
        // fallback safe
      }
    });

    // Sync theme across browser tabs
    const handleStorageChange = (e: StorageEvent) => {
      if (e.key === STORAGE_KEY && (e.newValue === "light" || e.newValue === "dark")) {
        setThemeState(e.newValue);
        applyThemeToDom(e.newValue);
      }
    };

    window.addEventListener("storage", handleStorageChange);
    return () => {
      cancelAnimationFrame(frameId);
      window.removeEventListener("storage", handleStorageChange);
    };
  }, [applyThemeToDom]);

  const setTheme = useCallback((newTheme: Theme) => {
    setThemeState(newTheme);
    try {
      localStorage.setItem(STORAGE_KEY, newTheme);
    } catch {
      // ignore
    }
    applyThemeToDom(newTheme);
  }, []);

  const toggleTheme = useCallback(
    (
      event?: React.MouseEvent | MouseEvent,
      variant: "circle-spread" | "swipe" | "ripple" | "morph" = "circle-spread"
    ) => {
      const nextTheme: Theme = theme === "dark" ? "light" : "dark";

      // Check if browser supports the View Transitions API
      // and user does not prefer reduced motion
      const supportsViewTransition =
        typeof document !== "undefined" &&
        "startViewTransition" in document &&
        !window.matchMedia("(prefers-reduced-motion: reduce)").matches;

      if (!supportsViewTransition) {
        setTheme(nextTheme);
        return;
      }

      // Calculate origin point for circle-spread or ripple
      let x = window.innerWidth / 2;
      let y = 0;

      if (event && "clientX" in event && event.clientX > 0) {
        x = event.clientX;
        y = event.clientY;
      } else if (event && event.currentTarget && "getBoundingClientRect" in event.currentTarget) {
        const rect = (event.currentTarget as HTMLElement).getBoundingClientRect();
        x = rect.left + rect.width / 2;
        y = rect.top + rect.height / 2;
      }

      // Execute smooth transition using document.startViewTransition
      const transition = (document as unknown as { startViewTransition: (cb: () => void) => { ready: Promise<void> } }).startViewTransition(() => {
        setTheme(nextTheme);
      });

      if (variant === "circle-spread" || variant === "ripple") {
        const endRadius = Math.hypot(
          Math.max(x, window.innerWidth - x),
          Math.max(y, window.innerHeight - y)
        );

        transition.ready.then(() => {
          const clipPath = [
            `circle(0px at ${x}px ${y}px)`,
            `circle(${endRadius}px at ${x}px ${y}px)`,
          ];

          document.documentElement.animate(
            {
              clipPath,
            },
            {
              duration: 480,
              easing: "cubic-bezier(0.25, 1, 0.5, 1)",
              pseudoElement: "::view-transition-new(root)",
            }
          );
        }).catch(() => {
          // graceful fallback
        });
      } else if (variant === "swipe") {
        transition.ready.then(() => {
          document.documentElement.animate(
            {
              clipPath: ["inset(0 100% 0 0)", "inset(0 0 0 0)"],
            },
            {
              duration: 400,
              easing: "ease-in-out",
              pseudoElement: "::view-transition-new(root)",
            }
          );
        }).catch(() => {
          // graceful fallback
        });
      }
    },
    [theme, setTheme]
  );

  return (
    <ThemeContext.Provider
      value={{
        theme,
        isDark: theme === "dark",
        toggleTheme,
        setTheme,
        isHydrated,
      }}
    >
      {children}
    </ThemeContext.Provider>
  );
}

export function useTheme() {
  const context = useContext(ThemeContext);
  if (!context) {
    throw new Error("useTheme must be used within a ThemeProvider");
  }
  return context;
}
