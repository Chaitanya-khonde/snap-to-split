"use client";

import { useEffect, useState } from "react";
import { AnimatePresence, motion } from "motion/react";

interface Spark {
  id: number;
  x: number;
  y: number;
  dx: number;
  dy: number;
  color: string;
  size: number;
}

const SPARK_EVENT = "snap-to-split-spark";

/** Call from any click handler to burst neon particles at (x, y) */
export function triggerSparks(x: number, y: number, color = "#10b981") {
  if (typeof window === "undefined") return;
  window.dispatchEvent(
    new CustomEvent(SPARK_EVENT, { detail: { x, y, color } })
  );
}

export default function ClickSparks() {
  const [sparks, setSparks] = useState<Spark[]>([]);

  useEffect(() => {
    let counter = 0;

    function handleSpark(e: Event) {
      const detail = (
        e as CustomEvent<{ x: number; y: number; color: string }>
      ).detail;
      if (!detail) return;

      const batch: Spark[] = Array.from({ length: 8 }, (_, i) => {
        const angle = (Math.PI * 2 * i) / 8 + (Math.random() - 0.5) * 0.4;
        const distance = 24 + Math.random() * 28;
        return {
          id: ++counter,
          x: detail.x,
          y: detail.y,
          dx: Math.cos(angle) * distance,
          dy: Math.sin(angle) * distance,
          color: detail.color,
          size: 4 + Math.random() * 3,
        };
      });

      setSparks((prev) => [...prev.slice(-24), ...batch]);

      const ids = new Set(batch.map((s) => s.id));
      window.setTimeout(() => {
        setSparks((prev) => prev.filter((s) => !ids.has(s.id)));
      }, 520);
    }

    window.addEventListener(SPARK_EVENT, handleSpark);
    return () => window.removeEventListener(SPARK_EVENT, handleSpark);
  }, []);

  return (
    <div className="pointer-events-none fixed inset-0 z-50 overflow-hidden">
      <AnimatePresence>
        {sparks.map((s) => (
          <motion.span
            key={s.id}
            initial={{ x: s.x, y: s.y, scale: 1, opacity: 1 }}
            animate={{
              x: s.x + s.dx,
              y: s.y + s.dy,
              scale: 0,
              opacity: 0,
            }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.48, ease: "easeOut" }}
            style={{
              width: s.size,
              height: s.size,
              backgroundColor: s.color,
              boxShadow: `0 0 10px ${s.color}`,
            }}
            className="fixed left-0 top-0 -ml-1 -mt-1 rounded-full"
          />
        ))}
      </AnimatePresence>
    </div>
  );
}