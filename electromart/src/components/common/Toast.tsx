"use client";

import React, { createContext, useContext, useState, useCallback } from "react";
import { CheckCircle2, AlertCircle, Info, X } from "lucide-react";

export type ToastType = "success" | "info" | "warning" | "error";

export interface ToastMessage {
  id: string;
  title: string;
  message?: string;
  type?: ToastType;
}

interface ToastContextValue {
  showToast: (title: string, message?: string, type?: ToastType) => void;
}

const ToastContext = createContext<ToastContextValue | null>(null);

export function ToastProvider({ children }: { children: React.ReactNode }) {
  const [toasts, setToasts] = useState<ToastMessage[]>([]);

  const removeToast = useCallback((id: string) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  const showToast = useCallback(
    (title: string, message?: string, type: ToastType = "success") => {
      const id = `${Date.now()}-${Math.random().toString(36).substring(2, 9)}`;
      setToasts((prev) => [...prev, { id, title, message, type }]);

      setTimeout(() => {
        removeToast(id);
      }, 3500);
    },
    [removeToast]
  );

  return (
    <ToastContext.Provider value={{ showToast }}>
      {children}

      {/* Floating Toast Container */}
      <div
        aria-live="polite"
        className="pointer-events-none fixed bottom-4 right-4 z-50 flex max-w-sm flex-col gap-2.5 p-4 sm:bottom-6 sm:right-6 w-full"
      >
        {toasts.map((toast) => {
          const isSuccess = toast.type === "success";
          const isWarning = toast.type === "warning" || toast.type === "error";

          return (
            <div
              key={toast.id}
              className="pointer-events-auto flex items-start gap-3 rounded-2xl bg-white border border-natural-beige p-4 shadow-lg transition-all animate-in slide-in-from-bottom-3 duration-200"
            >
              <div
                className={`mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-xl ${
                  isSuccess
                    ? "bg-olive-green/15 text-olive-green"
                    : isWarning
                    ? "bg-terracotta/15 text-terracotta"
                    : "bg-sage-green/20 text-coffee-brown"
                }`}
              >
                {isSuccess ? (
                  <CheckCircle2 className="h-4 w-4" />
                ) : isWarning ? (
                  <AlertCircle className="h-4 w-4" />
                ) : (
                  <Info className="h-4 w-4" />
                )}
              </div>

              <div className="flex-1">
                <h4 className="text-sm font-bold text-coffee-brown leading-tight">
                  {toast.title}
                </h4>
                {toast.message && (
                  <p className="mt-1 text-xs text-coffee-brown/70 leading-normal">
                    {toast.message}
                  </p>
                )}
              </div>

              <button
                type="button"
                onClick={() => removeToast(toast.id)}
                aria-label="Close notification"
                className="text-coffee-brown/40 hover:text-coffee-brown cursor-pointer p-0.5"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            </div>
          );
        })}
      </div>
    </ToastContext.Provider>
  );
}

export function useToast() {
  const context = useContext(ToastContext);
  if (!context) {
    return {
      showToast: (title: string, message?: string) => {
        // Fallback if rendered outside provider
        if (typeof window !== "undefined") {
          console.log(`[Toast] ${title}: ${message || ""}`);
        }
      },
    };
  }
  return context;
}
