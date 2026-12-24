"use client";

import React, { useEffect, useRef, useSyncExternalStore } from "react";

const emptySubscribe = () => () => {};

export interface CosmicDustProps {
  className?: string;
  particleCount?: number;
  interactive?: boolean;
}

interface Particle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  radius: number;
  baseAlpha: number;
  alpha: number;
  pulseSpeed: number;
  pulsePhase: number;
  color: string;
  trail: { x: number; y: number }[];
}

export default function CosmicDust({
  className = "",
  particleCount,
  interactive = true,
}: CosmicDustProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const mounted = useSyncExternalStore(
    emptySubscribe,
    () => true,
    () => false
  );

  useEffect(() => {
    if (!mounted) return;
    const canvas = canvasRef.current;
    if (!canvas) return;

    const ctx = canvas.getContext("2d", { alpha: true });
    if (!ctx) return;

    // Detect user reduced motion preference
    const prefersReducedMotion =
      typeof window !== "undefined" &&
      window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    // Dynamic color palettes matching ElectroMart & Cosmic aesthetic
    const darkPalette = [
      "rgba(250, 204, 21, ",  // Yellow / Golden Starlight (#FACC15)
      "rgba(253, 224, 71, ",  // Soft Golden Flare
      "rgba(163, 163, 128, ", // Sage Stardust (#A3A380)
      "rgba(231, 221, 204, ", // Celestial Ivory (#E7DDCC)
      "rgba(56, 189, 248, ",  // Ethereal Nebula Cyan
      "rgba(216, 180, 254, ", // Cosmic Violet
      "rgba(255, 255, 255, ", // Pure Star Light
    ];

    const lightPalette = [
      "rgba(107, 112, 92, ",  // Olive Stardust (#6B705C)
      "rgba(162, 103, 69, ",  // Terracotta Cosmic Dust (#A26745)
      "rgba(163, 163, 128, ", // Sage Green (#A3A380)
      "rgba(231, 221, 204, ", // Soft Ivory (#E7DDCC)
      "rgba(217, 119, 6, ",   // Amber Gold
      "rgba(197, 168, 128, ", // Champagne Flare
    ];

    // Detect dark mode from document class
    let isDark =
      typeof document !== "undefined" &&
      document.documentElement.classList.contains("dark");
    let currentPalette = isDark ? darkPalette : lightPalette;

    // MutationObserver to dynamically detect runtime theme changes without re-initializing canvas
    let themeObserver: MutationObserver | null = null;
    if (typeof MutationObserver !== "undefined" && typeof document !== "undefined") {
      themeObserver = new MutationObserver(() => {
        const newIsDark = document.documentElement.classList.contains("dark");
        if (newIsDark !== isDark) {
          isDark = newIsDark;
          currentPalette = isDark ? darkPalette : lightPalette;
          // Refresh existing particle colors to new palette
          particles.forEach((p) => {
            p.color = currentPalette[Math.floor(Math.random() * currentPalette.length)];
          });
        }
      });
      themeObserver.observe(document.documentElement, {
        attributes: true,
        attributeFilter: ["class"],
      });
    }

    let width = (canvas.width = window.innerWidth);
    let height = (canvas.height = window.innerHeight);

    // Responsive particle count (fewer on mobile for 60fps smoothness)
    const count =
      particleCount ||
      (width < 640 ? 45 : width < 1024 ? 75 : 110);

    const particles: Particle[] = [];
    for (let i = 0; i < count; i++) {
      const baseAlpha = 0.25 + Math.random() * 0.65;
      particles.push({
        x: Math.random() * width,
        y: Math.random() * height,
        vx: (Math.random() - 0.5) * (prefersReducedMotion ? 0.08 : 0.45),
        vy: (Math.random() - 0.5) * (prefersReducedMotion ? 0.08 : 0.45),
        radius: 0.8 + Math.random() * 2.2,
        baseAlpha,
        alpha: baseAlpha,
        pulseSpeed: 0.015 + Math.random() * 0.03,
        pulsePhase: Math.random() * Math.PI * 2,
        color: currentPalette[Math.floor(Math.random() * currentPalette.length)],
        trail: [],
      });
    }

    // Mouse coordinates tracking with safe zero-distance guard
    const mouse = {
      x: -9999,
      y: -9999,
      radius: 120,
      active: false,
    };

    const handleMouseMove = (e: MouseEvent) => {
      mouse.x = e.clientX;
      mouse.y = e.clientY;
      mouse.active = true;
    };

    const handleTouchMove = (e: TouchEvent) => {
      if (e.touches.length > 0) {
        mouse.x = e.touches[0].clientX;
        mouse.y = e.touches[0].clientY;
        mouse.active = true;
      }
    };

    const handleMouseLeave = () => {
      mouse.active = false;
      mouse.x = -9999;
      mouse.y = -9999;
    };

    if (interactive) {
      window.addEventListener("mousemove", handleMouseMove, { passive: true });
      window.addEventListener("touchmove", handleTouchMove, { passive: true });
      window.addEventListener("mouseleave", handleMouseLeave, { passive: true });
    }

    // Window Resize handling
    const handleResize = () => {
      width = canvas.width = window.innerWidth;
      height = canvas.height = window.innerHeight;
    };

    window.addEventListener("resize", handleResize, { passive: true });

    let animationFrameId: number;

    // Animation Loop
    const render = () => {
      ctx.clearRect(0, 0, width, height);

      // 1. Draw subtle ambient nebula background glows
      const grad1 = ctx.createRadialGradient(
        width * 0.3,
        height * 0.4,
        0,
        width * 0.3,
        height * 0.4,
        width * 0.5
      );
      grad1.addColorStop(0, isDark ? "rgba(107, 112, 92, 0.08)" : "rgba(163, 163, 128, 0.06)");
      grad1.addColorStop(1, "rgba(0, 0, 0, 0)");
      ctx.fillStyle = grad1;
      ctx.fillRect(0, 0, width, height);

      const grad2 = ctx.createRadialGradient(
        width * 0.75,
        height * 0.65,
        0,
        width * 0.75,
        height * 0.65,
        width * 0.45
      );
      grad2.addColorStop(0, isDark ? "rgba(250, 204, 21, 0.05)" : "rgba(162, 103, 69, 0.05)");
      grad2.addColorStop(1, "rgba(0, 0, 0, 0)");
      ctx.fillStyle = grad2;
      ctx.fillRect(0, 0, width, height);

      // 2. Constellation / dust connection lines between near neighbors
      const maxConnDist = 80;
      for (let i = 0; i < particles.length; i++) {
        for (let j = i + 1; j < particles.length; j++) {
          const dx = particles[i].x - particles[j].x;
          const dy = particles[i].y - particles[j].y;
          const dist = Math.hypot(dx, dy);

          if (dist < maxConnDist && dist > 0.001) {
            const lineAlpha = (1 - dist / maxConnDist) * 0.18;
            ctx.beginPath();
            ctx.strokeStyle = isDark
              ? `rgba(231, 221, 204, ${lineAlpha})`
              : `rgba(107, 112, 92, ${lineAlpha})`;
            ctx.lineWidth = 0.6;
            ctx.moveTo(particles[i].x, particles[i].y);
            ctx.lineTo(particles[j].x, particles[j].y);
            ctx.stroke();
          }
        }
      }

      // 3. Update & render each particle
      for (let i = 0; i < particles.length; i++) {
        const p = particles[i];

        // Safe Mouse interaction with zero-distance NaN protection
        if (mouse.active && interactive && !prefersReducedMotion) {
          const dx = mouse.x - p.x;
          const dy = mouse.y - p.y;
          const dist = Math.hypot(dx, dy);

          if (dist > 0.001 && dist < mouse.radius) {
            const force = (mouse.radius - dist) / mouse.radius;
            const angle = Math.atan2(dy, dx);
            // Gentle gravitational deflection
            p.vx -= Math.cos(angle) * force * 0.35;
            p.vy -= Math.sin(angle) * force * 0.35;
          }
        }

        // Apply friction to prevent runaway velocities
        p.vx *= 0.985;
        p.vy *= 0.985;

        // Position update
        p.x += p.vx;
        p.y += p.vy;

        // Wrap around screen boundaries smoothly
        if (p.x < -10) p.x = width + 10;
        if (p.x > width + 10) p.x = -10;
        if (p.y < -10) p.y = height + 10;
        if (p.y > height + 10) p.y = -10;

        // Pulsing twinkle alpha
        p.pulsePhase += p.pulseSpeed;
        p.alpha = Math.max(0.1, Math.min(1, p.baseAlpha + Math.sin(p.pulsePhase) * 0.25));

        // Store trail history (max 3 points for subtle motion blur)
        if (!prefersReducedMotion) {
          p.trail.unshift({ x: p.x, y: p.y });
          if (p.trail.length > 3) p.trail.pop();

          // Draw trail
          if (p.trail.length > 1) {
            ctx.beginPath();
            ctx.moveTo(p.trail[0].x, p.trail[0].y);
            for (let t = 1; t < p.trail.length; t++) {
              ctx.lineTo(p.trail[t].x, p.trail[t].y);
            }
            ctx.strokeStyle = `${p.color}${p.alpha * 0.35})`;
            ctx.lineWidth = p.radius * 0.6;
            ctx.stroke();
          }
        }

        // Draw particle with radiant glow
        ctx.save();
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.radius, 0, Math.PI * 2);
        ctx.fillStyle = `${p.color}${p.alpha})`;

        // Ambient glow
        ctx.shadowBlur = p.radius * 4;
        ctx.shadowColor = `${p.color}0.8)`;
        ctx.fill();
        ctx.restore();
      }

      animationFrameId = requestAnimationFrame(render);
    };

    animationFrameId = requestAnimationFrame(render);

    // Thorough cleanup of all handlers, listeners, observers, and frame loops
    return () => {
      cancelAnimationFrame(animationFrameId);
      if (themeObserver) {
        themeObserver.disconnect();
      }
      window.removeEventListener("resize", handleResize);
      if (interactive) {
        window.removeEventListener("mousemove", handleMouseMove);
        window.removeEventListener("touchmove", handleTouchMove);
        window.removeEventListener("mouseleave", handleMouseLeave);
      }
    };
  }, [mounted, particleCount, interactive]);

  if (!mounted) return null;

  return (
    <canvas
      ref={canvasRef}
      aria-hidden="true"
      className={`fixed inset-0 pointer-events-none ${className || "z-0"}`}
      style={{
        width: "100%",
        height: "100%",
      }}
    />
  );
}
