"use client";

import React, { useEffect, useRef, useState, useCallback, useSyncExternalStore } from "react";
import { ShieldCheck, Sparkles, User as UserIcon } from "lucide-react";

const emptySubscribe = () => () => {};

export interface HangingIdCardProps {
  name: string;
  role?: string;
  badgeId?: string;
  className?: string;
  interactive?: boolean;
}

/**
 * HangingIdCard Component
 * Features:
 * - Hanging woven lanyard and chrome metallic lock clip
 * - Real-time pendulum physics (gravity, length, velocity, angular acceleration, damping)
 * - Interactive mouse/touch drag with velocity release impulse
 * - Click-to-swing impulse
 * - Realistic holographic light sheen that shifts with card inclination
 * - Barcode, security chip, and glowing "ACTIVE" status indicator
 * - Dynamic customer name and safe badge identification
 * - Clean requestAnimationFrame loop and event listener disposal
 */
export default function HangingIdCard({
  name,
  role = "Customer",
  badgeId,
  className = "",
  interactive = true,
}: HangingIdCardProps) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const cardRef = useRef<HTMLDivElement | null>(null);

  // Physics state stored in refs to avoid re-triggering React renders during 60fps physics loop
  const physicsRef = useRef({
    angle: 0.22, // Initial angle in radians (~12.6 degrees for natural entry sway)
    angularVelocity: 0.0,
    angularAcceleration: 0.0,
    gravity: 0.0036, // Scaled gravitational constant
    damping: 0.984, // Natural air and lanyard resistance
    isDragging: false,
    dragStartAngle: 0,
    dragStartPointerAngle: 0,
    lastAngle: 0.22,
    lastTime: 0,
    pivotX: 0,
    pivotY: 0,
  });

  const [currentAngle, setCurrentAngle] = useState(0.22);
  const mounted = useSyncExternalStore(
    emptySubscribe,
    () => true,
    () => false
  );
  const animFrameIdRef = useRef<number | null>(null);

  // Derive initials and display name
  const displayName = name ? name.trim() : "Verified Customer";
  const initials = displayName
    .split(" ")
    .map((n) => n[0])
    .filter(Boolean)
    .slice(0, 2)
    .join("")
    .toUpperCase() || "EM";

  // Derive consistent, safe badge ID if not explicitly passed
  const safeBadgeId = badgeId || (() => {
    let hash = 0;
    for (let i = 0; i < displayName.length; i++) {
      hash = (hash << 5) - hash + displayName.charCodeAt(i);
      hash |= 0;
    }
    const num = Math.abs(hash % 9000) + 1000;
    return `EM-CUST-${num}`;
  })();

  // Compute pivot coordinates relative to viewport
  const updatePivot = useCallback(() => {
    if (!containerRef.current) return;
    const rect = containerRef.current.getBoundingClientRect();
    physicsRef.current.pivotX = rect.left + rect.width / 2;
    physicsRef.current.pivotY = rect.top + 8; // Top of the lanyard strap
  }, []);

  useEffect(() => {
    if (!mounted) return;
    updatePivot();
    window.addEventListener("resize", updatePivot, { passive: true });
    return () => window.removeEventListener("resize", updatePivot);
  }, [mounted, updatePivot]);

  // Main 60fps Pendulum Physics Loop
  useEffect(() => {
    if (!mounted) return;

    let isRunning = true;

    const tick = (timestamp: number) => {
      if (!isRunning) return;

      const p = physicsRef.current;

      if (!p.isDragging) {
        // Pendulum equation: theta'' = - (g / L) * sin(theta) - damping * theta'
        p.angularAcceleration = -p.gravity * Math.sin(p.angle);
        p.angularVelocity += p.angularAcceleration;
        p.angularVelocity *= p.damping;
        p.angle += p.angularVelocity;

        // Apply threshold stop to prevent micro-jitters at rest
        if (Math.abs(p.angle) < 0.0005 && Math.abs(p.angularVelocity) < 0.0001) {
          p.angle = 0;
          p.angularVelocity = 0;
        }

        p.lastAngle = p.angle;
        p.lastTime = timestamp;
      }

      // Sync rendered visual transform
      if (cardRef.current) {
        const degrees = (p.angle * 180) / Math.PI;
        cardRef.current.style.transform = `rotate(${degrees.toFixed(3)}deg)`;
      }

      setCurrentAngle(p.angle);
      animFrameIdRef.current = requestAnimationFrame(tick);
    };

    animFrameIdRef.current = requestAnimationFrame(tick);

    return () => {
      isRunning = false;
      if (animFrameIdRef.current) {
        cancelAnimationFrame(animFrameIdRef.current);
      }
    };
  }, [mounted]);

  // Pointer Drag Handlers (Mouse & Touch)
  const handlePointerDown = (e: React.PointerEvent) => {
    if (!interactive) return;
    updatePivot();

    const p = physicsRef.current;
    p.isDragging = true;
    p.angularVelocity = 0;

    const dx = e.clientX - p.pivotX;
    const dy = e.clientY - p.pivotY;
    p.dragStartPointerAngle = Math.atan2(dx, Math.max(dy, 20));
    p.dragStartAngle = p.angle;
    p.lastAngle = p.angle;
    p.lastTime = performance.now();

    (e.target as HTMLElement).setPointerCapture?.(e.pointerId);
  };

  const handlePointerMove = (e: React.PointerEvent) => {
    const p = physicsRef.current;
    if (!p.isDragging) return;

    const dx = e.clientX - p.pivotX;
    const dy = e.clientY - p.pivotY;
    const currentPointerAngle = Math.atan2(dx, Math.max(dy, 20));

    let newAngle = p.dragStartAngle + (currentPointerAngle - p.dragStartPointerAngle);

    // Limit maximum deflection angle to ±65 degrees (1.13 rad)
    newAngle = Math.max(-1.13, Math.min(1.13, newAngle));

    const now = performance.now();
    const dt = Math.max(16, now - p.lastTime);
    p.angularVelocity = (newAngle - p.lastAngle) / (dt / 16);
    p.lastAngle = newAngle;
    p.lastTime = now;
    p.angle = newAngle;

    if (cardRef.current) {
      const degrees = (newAngle * 180) / Math.PI;
      cardRef.current.style.transform = `rotate(${degrees.toFixed(3)}deg)`;
    }
    setCurrentAngle(newAngle);
  };

  const handlePointerUp = (e: React.PointerEvent) => {
    const p = physicsRef.current;
    if (!p.isDragging) return;
    p.isDragging = false;

    // Impart natural release impulse based on drag speed
    p.angularVelocity = Math.max(-0.08, Math.min(0.08, p.angularVelocity * 0.45));

    try {
      (e.target as HTMLElement).releasePointerCapture?.(e.pointerId);
    } catch {
      // ignore
    }
  };

  // Click-to-Swing Impulse
  const handleClick = () => {
    if (!interactive) return;
    const p = physicsRef.current;
    if (p.isDragging) return;

    // Alternate impulse direction based on current inclination
    const impulse = p.angle >= 0 ? -0.045 : 0.045;
    p.angularVelocity += impulse;
  };

  if (!mounted) {
    return <div className="h-64 w-full" aria-hidden="true" />;
  }

  // Dynamic holographic sheen position based on angle
  const degrees = (currentAngle * 180) / Math.PI;
  const sheenGradientAngle = 115 + degrees * 1.5;

  return (
    <div
      ref={containerRef}
      className={`relative flex flex-col items-center select-none ${className}`}
      style={{ perspective: 1000 }}
    >
      {/* 1. Lanyard Suspension Anchor (Mount point at top) */}
      <div className="relative z-30 flex flex-col items-center">
        {/* Metal ceiling / frame anchor ring */}
        <div className="w-6 h-2 rounded-full bg-gradient-to-r from-zinc-600 via-zinc-400 to-zinc-600 shadow-sm border border-zinc-500/40" />
      </div>

      {/* 2. Pendulum Swinging Container (Origin at pivot top center) */}
      <div
        ref={cardRef}
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={handlePointerUp}
        onPointerCancel={handlePointerUp}
        onClick={handleClick}
        className="relative flex flex-col items-center cursor-grab active:cursor-grabbing will-change-transform touch-none"
        style={{
          transformOrigin: "top center",
          transform: `rotate(${degrees.toFixed(3)}deg)`,
        }}
      >
        {/* --- A. LANYARD STRAP --- */}
        <div className="relative w-7 h-20 sm:h-24 flex justify-center">
          {/* Main woven ribbon texture */}
          <div
            className="w-5 h-full rounded-xs shadow-md border-x border-black/20 flex flex-col items-center justify-around overflow-hidden"
            style={{
              background: "linear-gradient(180deg, #2b3925 0%, #44533c 50%, #364430 100%)",
            }}
          >
            {/* Woven stitch lines */}
            <div className="w-full h-full opacity-25 flex justify-between px-0.5 pointer-events-none">
              <div className="w-px h-full border-r border-dashed border-white/60" />
              <div className="w-px h-full border-r border-dashed border-white/60" />
            </div>
          </div>
        </div>

        {/* --- B. METALLIC LOCK CLIP & SWIVEL CLASP --- */}
        <div className="relative z-20 -mt-1 flex flex-col items-center pointer-events-none">
          {/* Metallic crimp band */}
          <div className="w-6 h-3 rounded-xs bg-gradient-to-r from-zinc-400 via-zinc-200 to-zinc-400 border border-zinc-400/80 shadow-xs" />

          {/* Chrome Swivel Ring */}
          <div className="w-4 h-4 rounded-full border-2 border-zinc-300 bg-transparent -mt-1 shadow-xs" />

          {/* Heavy-duty metallic badge clip */}
          <div className="w-5 h-6 rounded-t-sm rounded-b-md bg-gradient-to-b from-zinc-300 via-zinc-100 to-zinc-400 border border-zinc-400/80 shadow-sm flex items-center justify-center -mt-1">
            <div className="w-2.5 h-1 rounded-full bg-zinc-600/70" />
          </div>
        </div>

        {/* --- C. PHYSICAL ID BADGE CARD --- */}
        <div
          className="relative z-10 -mt-2 w-56 sm:w-64 rounded-2xl p-4 sm:p-4.5 bg-gradient-to-b from-white via-zinc-50 to-warm-ivory border border-natural-beige/80 shadow-2xl overflow-hidden transition-shadow"
          style={{
            boxShadow: `0 ${18 + Math.abs(degrees) * 0.4}px ${35 + Math.abs(degrees) * 0.5}px rgba(30, 27, 24, 0.28)`,
          }}
        >
          {/* Card Top Punch Hole Slot for Clasp */}
          <div className="mx-auto w-8 h-2 rounded-full bg-zinc-800/80 border border-zinc-600/50 mb-3 shadow-inner" />

          {/* Realistic Holographic Gloss Sheen Overlay */}
          <div
            className="absolute inset-0 pointer-events-none opacity-40 transition-opacity duration-300 mix-blend-overlay"
            style={{
              background: `linear-gradient(${sheenGradientAngle}deg, transparent 25%, rgba(255, 255, 255, 0.8) 50%, transparent 75%)`,
            }}
          />

          {/* Brand Header */}
          <div className="flex items-center justify-between border-b border-natural-beige/60 pb-2.5 mb-3">
            <div className="flex items-center gap-1.5">
              <span className="text-sm font-black tracking-tight text-coffee-brown">
                ⚡ ELECTROMART
              </span>
            </div>
            <span className="text-[9px] font-extrabold uppercase tracking-widest text-olive-green bg-olive-green/10 px-2 py-0.5 rounded-full border border-olive-green/20">
              MEMBER PASS
            </span>
          </div>

          {/* Customer Profile Section */}
          <div className="flex items-center gap-3 mb-3">
            {/* Avatar Badge with Glow */}
            <div className="relative w-12 h-12 rounded-xl bg-gradient-to-br from-olive-green to-olive-dark text-pure-white flex items-center justify-center font-black text-base shadow-md shadow-olive-green/30 shrink-0">
              <span>{initials}</span>
              <div className="absolute -bottom-1 -right-1 w-4 h-4 rounded-full bg-amber-400 border border-white flex items-center justify-center text-[8px] text-coffee-brown font-bold shadow-xs">
                ★
              </div>
            </div>

            {/* Dynamic Customer Name & Status */}
            <div className="min-w-0 flex-1">
              <h3 className="text-sm sm:text-base font-extrabold text-coffee-brown truncate leading-tight">
                {displayName}
              </h3>
              <div className="flex items-center gap-1.5 mt-0.5">
                <ShieldCheck className="h-3 w-3 text-olive-green shrink-0" />
                <span className="text-[11px] font-bold text-coffee-brown/75 truncate">
                  {role}
                </span>
              </div>
            </div>
          </div>

          {/* Safe Badge ID & Security Strip */}
          <div className="bg-warm-ivory/60 rounded-xl p-2 border border-natural-beige/60 flex items-center justify-between mb-3">
            <div>
              <span className="block text-[8px] font-bold uppercase tracking-wider text-coffee-brown/50">
                Badge ID
              </span>
              <span className="text-[11px] font-mono font-extrabold text-coffee-brown">
                {safeBadgeId}
              </span>
            </div>

            {/* Glowing Active Status Pill */}
            <div className="flex items-center gap-1.5 px-2 py-0.5 rounded-full bg-emerald-500/10 border border-emerald-500/30 text-emerald-700">
              <span className="relative flex h-2 w-2">
                <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75" />
                <span className="relative inline-flex rounded-full h-2 w-2 bg-emerald-500" />
              </span>
              <span className="text-[10px] font-extrabold tracking-wider">ACTIVE</span>
            </div>
          </div>

          {/* High-Detail Simulated Barcode */}
          <div className="pt-1 border-t border-natural-beige/50">
            <div className="h-6 w-full flex items-center justify-between px-1 opacity-80 overflow-hidden">
              {[4, 2, 6, 1, 3, 5, 2, 4, 1, 6, 3, 2, 5, 1, 4, 2, 6, 3, 1, 5, 2, 4, 3, 6, 2, 1, 5, 4, 2, 6, 3].map(
                (w, idx) => (
                  <div
                    key={idx}
                    className="h-full bg-coffee-brown"
                    style={{ width: `${w * 0.75}px` }}
                  />
                )
              )}
            </div>
            <div className="flex items-center justify-between mt-1 text-[8px] font-mono text-coffee-brown/50">
              <span>SECURITY VERIFIED</span>
              <span>AUTHENTICATED PASS</span>
            </div>
          </div>

          {/* Interactive Hint Indicator */}
          <div className="mt-2 text-center">
            <span className="text-[9px] font-medium text-coffee-brown/40 italic">
              • Drag or tap badge to swing •
            </span>
          </div>
        </div>
      </div>
    </div>
  );
}
