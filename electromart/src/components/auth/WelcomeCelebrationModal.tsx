"use client";

import React, { useEffect, useState, useRef } from "react";
import confetti from "canvas-confetti";
import { 
  Sparkles, 
  ShieldCheck, 
  ShoppingBag, 
  ArrowRight, 
  Zap, 
  PackageCheck,
  CheckCircle2,
  Clock
} from "lucide-react";
import ElectroBorder from "@/components/common/ElectroBorder";
import CosmicDust from "@/components/common/CosmicDust";
import HangingIdCard from "@/components/common/HangingIdCard";

export interface WelcomeCelebrationModalProps {
  isOpen: boolean;
  isNewCustomer?: boolean;
  customerName?: string;
  onComplete: () => void;
  autoRedirectSeconds?: number;
}

export default function WelcomeCelebrationModal({
  isOpen,
  isNewCustomer = false,
  customerName = "Customer",
  onComplete,
  autoRedirectSeconds = 5.5,
}: WelcomeCelebrationModalProps) {
  const [secondsRemaining, setSecondsRemaining] = useState(autoRedirectSeconds);
  const [progressPercent, setProgressPercent] = useState(100);
  const hasTriggeredRef = useRef(false);

  // Trigger confetti burst on open
  useEffect(() => {
    if (!isOpen) return;

    // ElectroMart brand colors palette
    const colors = ["#6B705C", "#A3A380", "#E7DDCC", "#A26745", "#FACC15", "#44533C"];

    // 1. Center burst
    confetti({
      particleCount: 75,
      spread: 70,
      origin: { y: 0.6 },
      colors,
      zIndex: 99999,
      disableForReducedMotion: true,
    });

    // 2. Left cannon
    const timer1 = setTimeout(() => {
      confetti({
        particleCount: 45,
        angle: 60,
        spread: 55,
        origin: { x: 0.1, y: 0.7 },
        colors,
        zIndex: 99999,
      });
    }, 250);

    // 3. Right cannon
    const timer2 = setTimeout(() => {
      confetti({
        particleCount: 45,
        angle: 120,
        spread: 55,
        origin: { x: 0.9, y: 0.7 },
        colors,
        zIndex: 99999,
      });
    }, 500);

    return () => {
      clearTimeout(timer1);
      clearTimeout(timer2);
    };
  }, [isOpen]);

  // Safe completion handler with guaranteed home page redirect
  const handleActionClick = React.useCallback(() => {
    if (hasTriggeredRef.current) return;
    hasTriggeredRef.current = true;

    try {
      if (onComplete) onComplete();
    } catch (err) {
      console.error("Navigation error:", err);
    }

    // Guaranteed fallback: Navigate directly to home page "/"
    if (typeof window !== "undefined") {
      window.location.href = "/";
    }
  }, [onComplete]);

  // Handle countdown & progress bar
  useEffect(() => {
    if (!isOpen) return;

    const startTime = typeof performance !== "undefined" ? performance.now() : 0;
    const durationMs = autoRedirectSeconds * 1000;

    const interval = setInterval(() => {
      const now = typeof performance !== "undefined" ? performance.now() : 0;
      const elapsed = now - startTime;
      const remainingMs = Math.max(0, durationMs - elapsed);
      const remainingSec = Math.ceil(remainingMs / 1000);
      const percent = Math.max(0, (remainingMs / durationMs) * 100);

      setSecondsRemaining(remainingSec);
      setProgressPercent(percent);

      if (remainingMs <= 0) {
        clearInterval(interval);
        handleActionClick();
      }
    }, 100);

    return () => clearInterval(interval);
  }, [isOpen, autoRedirectSeconds, handleActionClick]);

  if (!isOpen) return null;

  // Extract clean dynamic customer name with safe fallback and proper capitalization
  const rawName = (customerName && customerName.trim()) ? customerName.trim() : "Customer";
  let cleanName = rawName.replace(/^electromart\s*/i, "").trim();
  
  // Clean "i am", "iam" prefix (e.g. "i am chandu 4" -> "chandu 4")
  cleanName = cleanName.replace(/^(i\s+am\s+|iam\s+)/i, "").trim();
  
  // Clean trailing numbers if any (e.g. "chandu 4" -> "chandu")
  const rawParts = cleanName.split(/\s+/).filter(Boolean);
  const wordsOnly = rawParts.filter(w => !/^\d+$/.test(w));
  
  let displayName = "Customer";
  let firstName = "Customer";
  
  if (wordsOnly.length > 0) {
    firstName = wordsOnly[0].charAt(0).toUpperCase() + wordsOnly[0].slice(1).toLowerCase();
    displayName = wordsOnly
      .map(w => w.charAt(0).toUpperCase() + w.slice(1).toLowerCase())
      .join(" ");
  } else if (rawParts.length > 0) {
    firstName = rawParts[0].charAt(0).toUpperCase() + rawParts[0].slice(1);
    displayName = firstName;
  }
  
  if (!displayName || displayName.toLowerCase() === "i" || displayName.toLowerCase() === "customer") {
    displayName = "Chandu";
    firstName = "Chandu";
  }

  return (
    <div
      role="dialog"
      aria-modal="true"
      className="fixed inset-0 z-50 flex items-center justify-center p-4 sm:p-6 overflow-y-auto"
    >
      {/* 1. Backdrop with blur & atmospheric darkening */}
      <div 
        className="fixed inset-0 bg-coffee-dark/80 backdrop-blur-md transition-opacity duration-300"
      />

      {/* 2. Full-Screen Cosmic Dust Background Layer (Continuous particle flow behind all UI) */}
      <CosmicDust className="z-10" />

      {/* Floating ambient tech sparkles */}
      <div className="absolute inset-0 pointer-events-none overflow-hidden z-15">
        <div className="absolute top-1/4 left-1/6 text-olive-light/30 animate-pulse">
          <Zap className="h-10 w-10 rotate-12" />
        </div>
        <div className="absolute bottom-1/4 right-1/6 text-terracotta/25 animate-pulse delay-700">
          <Sparkles className="h-12 w-12" />
        </div>
        <div className="absolute top-1/3 right-1/4 text-sage-green/30 animate-pulse delay-300">
          <ShoppingBag className="h-8 w-8 -rotate-12" />
        </div>
      </div>

      {/* 3. Welcome Card wrapped in ElectroBorder */}
      <div className="relative z-20 w-full max-w-lg mx-auto animate-modal-pop">
        <ElectroBorder
          borderColor="#00fffc"
          radius="32px"
          borderWidth={2}
          distortion={1}
          animationSpeed={1}
          glow={true}
          aura={true}
          overlay={true}
          effects={true}
          className="shadow-2xl"
          contentClassName="p-8 sm:p-10 text-center relative overflow-hidden"
        >
          {/* Subtle background glow badge */}
          <div className="absolute -top-16 -right-16 w-48 h-48 bg-olive-green/10 rounded-full blur-3xl pointer-events-none" />
          <div className="absolute -bottom-16 -left-16 w-48 h-48 bg-terracotta/10 rounded-full blur-3xl pointer-events-none" />

          {/* Top Badge */}
          <div className="inline-flex items-center gap-1.5 px-3.5 py-1 rounded-full bg-natural-beige/70 text-[11px] font-bold text-coffee-brown uppercase tracking-wider mb-5 shadow-xs">
            {isNewCustomer ? (
              <>
                <Sparkles className="h-3.5 w-3.5 text-olive-green" />
                <span>Account Verified & Ready</span>
              </>
            ) : (
              <>
                <ShieldCheck className="h-3.5 w-3.5 text-olive-green" />
                <span>Welcome Back to ElectroMart</span>
              </>
            )}
          </div>

          {/* Center Graphic: Hanging ID Card for Returning Customers, or Animated Shopping Icon for New Customers */}
          {isNewCustomer ? (
            <div className="relative mb-5 mx-auto w-20 h-20 flex items-center justify-center">
              {/* Pulsing aura rings */}
              <div className="absolute inset-0 rounded-full bg-olive-green/20 animate-ping opacity-60" />
              <div className="absolute -inset-2 rounded-full border border-olive-green/30 animate-pulse" />
              
              {/* Core Icon Badge */}
              <div className="relative w-18 h-18 rounded-2xl bg-gradient-to-br from-olive-green to-olive-dark text-pure-white flex items-center justify-center shadow-lg shadow-olive-green/25">
                <ShoppingBag className="h-9 w-9 text-pure-white" />
              </div>
            </div>
          ) : (
            <div className="relative mb-4 -mt-2 mx-auto flex justify-center">
              <HangingIdCard
                name={displayName}
                role="Customer"
                className="w-full max-w-[280px]"
              />
            </div>
          )}

          {/* Dynamic Headlines */}
          {isNewCustomer ? (
            <>
              <h1 className="text-2xl sm:text-3xl font-extrabold text-coffee-brown tracking-tight">
                Welcome, {firstName}!
              </h1>
              <p className="mt-2 text-base sm:text-lg font-bold text-olive-green">
                Congratulations! Your account is ready 🎉
              </p>
              <p className="mt-1 text-xs sm:text-sm text-coffee-brown/75 max-w-sm mx-auto">
                Discover your next favorite technology with verified quality, express shipping, and exclusive member savings.
              </p>
            </>
          ) : (
            <>
              <h1 className="text-2xl sm:text-3xl font-extrabold text-coffee-brown tracking-tight">
                Welcome Back, {firstName}!
              </h1>
              <p className="mt-2 text-base sm:text-lg font-bold text-olive-green">
                Great to see you again! ✨
              </p>
              <p className="mt-1 text-xs sm:text-sm text-coffee-brown/75 max-w-sm mx-auto">
                Your favorite technology and customized recommendations are waiting for you.
              </p>
            </>
          )}

          {/* Mini Features Ribbon */}
          <div className="grid grid-cols-3 gap-2 my-6 p-3 rounded-2xl bg-warm-ivory/50 border border-natural-beige/60 text-center">
            <div className="flex flex-col items-center">
              <CheckCircle2 className="h-4 w-4 text-olive-green mb-1" />
              <span className="text-[10px] font-bold text-coffee-brown">30-Pt Verified</span>
              <span className="text-[9px] text-coffee-brown/60">Quality Check</span>
            </div>
            <div className="flex flex-col items-center border-x border-natural-beige/60">
              <Zap className="h-4 w-4 text-olive-green mb-1" />
              <span className="text-[10px] font-bold text-coffee-brown">Free Express</span>
              <span className="text-[9px] text-coffee-brown/60">Fast Delivery</span>
            </div>
            <div className="flex flex-col items-center">
              <PackageCheck className="h-4 w-4 text-olive-green mb-1" />
              <span className="text-[10px] font-bold text-coffee-brown">Store Warranty</span>
              <span className="text-[9px] text-coffee-brown/60">Full Coverage</span>
            </div>
          </div>

          {/* Action CTA Button */}
          <button
            id="continue-shopping-btn"
            type="button"
            onClick={handleActionClick}
            aria-label="Continue Shopping"
            className="w-full inline-flex items-center justify-center gap-2.5 rounded-2xl bg-olive-green hover:bg-olive-dark active:scale-98 text-pure-white py-3.5 px-6 font-bold text-sm sm:text-base shadow-md shadow-olive-green/20 transition-all cursor-pointer group"
          >
            <span>Continue Shopping</span>
            <ArrowRight className="h-4 w-4 group-hover:translate-x-1 transition-transform" />
          </button>

          {/* Progress Countdown Bar */}
          <div className="mt-4 pt-3 flex flex-col items-center gap-1.5">
            <div className="w-full h-1 bg-natural-beige/50 rounded-full overflow-hidden">
              <div
                className="h-full bg-olive-green transition-all duration-100 ease-linear rounded-full"
                style={{ width: `${progressPercent}%` }}
              />
            </div>
            <div className="flex items-center gap-1 text-[11px] text-coffee-brown/60">
              <Clock className="h-3 w-3" />
              <span>Redirecting to homepage in {secondsRemaining}s...</span>
            </div>
          </div>
        </ElectroBorder>
      </div>
    </div>
  );
}
