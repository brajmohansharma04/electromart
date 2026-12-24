"use client";

import React, { useState, useEffect } from "react";
import { ArrowUp } from "lucide-react";

export default function ScrollToTop() {
  const [isVisible, setIsVisible] = useState(false);

  useEffect(() => {
    const handleScroll = () => {
      if (window.scrollY > 350) {
        setIsVisible(true);
      } else {
        setIsVisible(false);
      }
    };

    window.addEventListener("scroll", handleScroll, { passive: true });
    return () => window.removeEventListener("scroll", handleScroll);
  }, []);

  const scrollToTop = () => {
    window.scrollTo({
      top: 0,
      behavior: "smooth",
    });
  };

  if (!isVisible) return null;

  return (
    <button
      type="button"
      onClick={scrollToTop}
      aria-label="Scroll back to top"
      className="fixed bottom-5 left-5 sm:bottom-6 sm:left-6 z-40 flex h-11 w-11 items-center justify-center rounded-2xl bg-slate-900/90 hover:bg-blue-600 text-white shadow-xl shadow-blue-600/20 backdrop-blur-md border border-slate-700/60 transition-all duration-300 hover:scale-110 active:scale-95 cursor-pointer animate-fadeIn"
    >
      <ArrowUp className="h-5 w-5" />
    </button>
  );
}
