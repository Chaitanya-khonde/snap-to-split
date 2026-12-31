"use client";

import { useEffect, useRef, useState } from "react";
import { formatINR } from "@/lib/upi";

interface AnimatedRupeeProps {
  value: number;
  className?: string;
}

export default function AnimatedRupee({
  value,
  className,
}: AnimatedRupeeProps) {
  const [display, setDisplay] = useState(value);
  const prevRef = useRef(value);

  useEffect(() => {
    const from = prevRef.current;
    const to = value;
    prevRef.current = to;

    if (Math.abs(from - to) < 0.005) {
      setDisplay(to);
      return;
    }

    const duration = 320;
    const start = performance.now();
    let frameId = 0;

    const tick = (now: number) => {
      const progress = Math.min(1, (now - start) / duration);
      const eased = 1 - Math.pow(1 - progress, 3);
      setDisplay(from + (to - from) * eased);

      if (progress < 1) {
        frameId = requestAnimationFrame(tick);
      } else {
        setDisplay(to);
      }
    };

    frameId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frameId);
  }, [value]);

  return <span className={className}>{formatINR(display)}</span>;
}