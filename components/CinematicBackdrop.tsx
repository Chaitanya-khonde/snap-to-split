"use client";

import { useEffect, useRef, useState } from "react";
import { THEMES, type ThemeKey } from "@/components/AmbientBackground";

export type BackdropMode = "cyber" | "aurora" | "particles" | "media";

const THEME_ACCENT_RGB: Record<ThemeKey, string> = {
  emerald: "16, 185, 129",
  sunset: "245, 158, 11",
  violet: "139, 92, 246",
};

interface CinematicBackdropProps {
  theme: ThemeKey;
  mode: BackdropMode;
  customMediaUrl: string | null;
  customMediaType: "video" | "image";
  overlayDim: number; // 0.3 to 0.85
}

export default function CinematicBackdrop({
  theme,
  mode,
  customMediaUrl,
  customMediaType,
  overlayDim,
}: CinematicBackdropProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [defaultVideoMissing, setDefaultVideoMissing] = useState(false);

  const active = THEMES[theme] ?? THEMES.emerald;
  const accentRgb = THEME_ACCENT_RGB[theme] ?? THEME_ACCENT_RGB.emerald;

  // Determine whether we need the live 60fps canvas renderer
  const showCanvas =
    mode === "cyber" ||
    mode === "particles" ||
    (mode === "media" && !customMediaUrl && defaultVideoMissing);

  useEffect(() => {
    if (!showCanvas) return;
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    let frameId = 0;
    let width = (canvas.width = window.innerWidth);
    let height = (canvas.height = window.innerHeight);

    const handleResize = () => {
      width = canvas.width = window.innerWidth;
      height = canvas.height = window.innerHeight;
    };
    window.addEventListener("resize", handleResize);

    const dots = Array.from({ length: 65 }, () => ({
      x: Math.random() * width,
      y: Math.random() * height,
      r: 1 + Math.random() * 2.4,
      vx: (Math.random() - 0.5) * 0.45,
      vy: -0.25 - Math.random() * 0.55,
      alpha: 0.2 + Math.random() * 0.55,
    }));

    let gridOffset = 0;

    const render = () => {
      ctx.clearRect(0, 0, width, height);

      if (mode === "cyber" || mode === "media") {
        // 3D Synthwave / Fintech perspective moving floor grid
        const horizonY = height * 0.56;
        const centerX = width / 2;
        gridOffset = (gridOffset + 0.55) % 44;

        ctx.strokeStyle = `rgba(${accentRgb}, 0.16)`;
        ctx.lineWidth = 1;

        // Perspective vertical lines
        for (let i = -14; i <= 14; i++) {
          ctx.beginPath();
          ctx.moveTo(centerX + i * 38, horizonY);
          ctx.lineTo(centerX + i * 210, height + 40);
          ctx.stroke();
        }

        // Animated horizontal depth lines
        for (let row = 0; row < 16; row++) {
          const progress = (row * 44 + gridOffset) / (16 * 44);
          const eased = progress * progress;
          const y = horizonY + eased * (height - horizonY + 40);
          ctx.strokeStyle = `rgba(${accentRgb}, ${0.04 + eased * 0.2})`;
          ctx.beginPath();
          ctx.moveTo(0, y);
          ctx.lineTo(width, y);
          ctx.stroke();
        }

        // Soft horizon glow
        const glow = ctx.createRadialGradient(
          centerX,
          horizonY,
          10,
          centerX,
          horizonY,
          width * 0.55
        );
        glow.addColorStop(0, `rgba(${accentRgb}, 0.22)`);
        glow.addColorStop(1, "rgba(0, 0, 0, 0)");
        ctx.fillStyle = glow;
        ctx.fillRect(0, 0, width, height);
      }

      // Floating luminous bokeh particles + subtle constellations
      for (let i = 0; i < dots.length; i++) {
        const d = dots[i];
        d.x += d.vx;
        d.y += d.vy;

        if (d.y < -10) {
          d.y = height + 10;
          d.x = Math.random() * width;
        }
        if (d.x < -10) d.x = width + 10;
        if (d.x > width + 10) d.x = -10;

        ctx.beginPath();
        ctx.arc(d.x, d.y, d.r, 0, Math.PI * 2);
        ctx.fillStyle = `rgba(${accentRgb}, ${d.alpha})`;
        ctx.fill();

        if (mode === "particles") {
          for (let j = i + 1; j < dots.length; j++) {
            const other = dots[j];
            const dist = Math.hypot(d.x - other.x, d.y - other.y);
            if (dist < 115) {
              ctx.strokeStyle = `rgba(${accentRgb}, ${(1 - dist / 115) * 0.16})`;
              ctx.lineWidth = 0.8;
              ctx.beginPath();
              ctx.moveTo(d.x, d.y);
              ctx.lineTo(other.x, other.y);
              ctx.stroke();
            }
          }
        }
      }

      frameId = requestAnimationFrame(render);
    };

    frameId = requestAnimationFrame(render);
    return () => {
      cancelAnimationFrame(frameId);
      window.removeEventListener("resize", handleResize);
    };
  }, [showCanvas, mode, accentRgb]);

  const activeMediaSrc = customMediaUrl ?? "/bg-video.mp4";
  const renderMediaLayer =
    mode === "media" && (Boolean(customMediaUrl) || !defaultVideoMissing);

  return (
    <div className="pointer-events-none fixed inset-0 z-0 overflow-hidden bg-[#06090f]">
      {/* Real Looping Video or Background Image Layer */}
      {renderMediaLayer &&
        (customMediaType === "image" && customMediaUrl ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src={activeMediaSrc}
            alt="Custom ambient backdrop"
            className="h-full w-full scale-105 object-cover"
          />
        ) : (
          <video
            key={activeMediaSrc}
            src={activeMediaSrc}
            autoPlay
            loop
            muted
            playsInline
            onError={() => {
              if (!customMediaUrl) setDefaultVideoMissing(true);
            }}
            className="h-full w-full scale-105 object-cover"
          />
        ))}

      {/* Ambient Floating Orbs (always adds subtle color depth in Aurora & Cyber) */}
      {(mode === "aurora" || mode === "cyber" || mode === "particles") && (
        <>
          <div
            className={`animate-orb-1 absolute -left-24 -top-24 h-96 w-96 rounded-full blur-[110px] transition-colors duration-700 ${active.orb1}`}
          />
          <div
            className={`animate-orb-2 absolute -bottom-28 -right-24 h-[26rem] w-[26rem] rounded-full blur-[120px] transition-colors duration-700 ${active.orb2}`}
          />
          <div
            className={`animate-orb-1 absolute left-1/2 top-1/2 h-72 w-72 -translate-x-1/2 -translate-y-1/2 rounded-full blur-[120px] transition-colors duration-700 ${active.orb3}`}
          />
        </>
      )}

      {/* 60fps Live Motion Canvas (3D Grid / Constellation Particles) */}
      {showCanvas && (
        <canvas ref={canvasRef} className="absolute inset-0 h-full w-full" />
      )}

      {/* Adaptive Dark Cinema Vignette for Razor-Sharp Text Readability */}
      <div
        className="absolute inset-0 transition-opacity duration-300"
        style={{
          background: `radial-gradient(circle at 50% 20%, rgba(6, 9, 15, ${Math.max(
            0.2,
            overlayDim - 0.18
          )}), rgba(6, 9, 15, ${Math.min(0.94, overlayDim + 0.16)}))`,
        }}
      />
    </div>
  );
}