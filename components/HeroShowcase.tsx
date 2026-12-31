"use client";

import { useState } from "react";
import { motion } from "motion/react";
import {
  ArrowDown,
  Camera,
  CheckCircle2,
  Dices,
  Paintbrush,
  QrCode,
  Sparkles,
  Wand2,
} from "lucide-react";

interface HeroShowcaseProps {
  onStartSplitting: () => void;
  onLoadDemo: (e: React.MouseEvent) => void;
  onOpenRoulette: (e: React.MouseEvent) => void;
}

const MARQUEE_ITEMS = [
  "Gemini AI Receipt OCR",
  "Exact Paise Math (Zero Drift)",
  "1-Tap GPay / PhonePe / Paytm UPI",
  "Drag-and-Drop Paint-to-Split",
  "1× / 2× / 3× Weighted Portions",
  "Spin Bill Roulette",
  "Downloadable PNG Story Cards",
  "Zero Login Required",
];

const BENTO_CARDS = [
  {
    step: "01",
    icon: Camera,
    title: "Laser-Scan Any Bill",
    desc: "Snap a cafe receipt or drop a gallery photo. Gemini reads every dish, GST, and discount in seconds.",
    accent: "from-emerald-500/20 to-teal-500/5 border-emerald-500/30 text-emerald-300",
  },
  {
    step: "02",
    icon: Paintbrush,
    title: "Paint, Drag & Weight",
    desc: "Drag friends onto dishes, bump someone to 2× portions, or spin Bill Roulette when no one wants to pay.",
    accent: "from-violet-500/20 to-fuchsia-500/5 border-violet-500/30 text-violet-300",
  },
  {
    step: "03",
    icon: QrCode,
    title: "Settle via UPI & Confetti",
    desc: "Share a live link, send 1-tap WhatsApp nudges, export a Story Card PNG, and celebrate 100% settled.",
    accent: "from-amber-500/20 to-orange-500/5 border-amber-500/30 text-amber-300",
  },
];

export default function HeroShowcase({
  onStartSplitting,
  onLoadDemo,
  onOpenRoulette,
}: HeroShowcaseProps) {
  const [tilt, setTilt] = useState({ rx: 0, ry: 0 });

  return (
    <section className="space-y-8 pb-2 pt-2">
      {/* Main Split Hero Grid */}
      <div className="grid items-center gap-8 lg:grid-cols-12">
        {/* Left: Bold Kinetic Headline & CTAs */}
        <motion.div
          initial={{ opacity: 0, y: 18 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ type: "spring", stiffness: 260, damping: 24 }}
          className="space-y-5 lg:col-span-7"
        >
          <div className="inline-flex items-center gap-2 rounded-full border border-emerald-500/30 bg-emerald-500/10 px-3.5 py-1.5 text-xs font-semibold text-emerald-300 backdrop-blur-md">
            <Sparkles className="h-3.5 w-3.5" />
            AI Receipt Scanner &middot; Built for Indian Squads
          </div>

          <h2 className="text-4xl font-black leading-[1.06] tracking-tight text-white sm:text-5xl">
            Split bills at the{" "}
            <span className="bg-gradient-to-r from-emerald-400 via-teal-300 to-cyan-400 bg-clip-text text-transparent">
              speed of a tap.
            </span>
          </h2>

          <p className="max-w-xl text-sm leading-relaxed text-zinc-400 sm:text-base">
            No awkward calculator math at the table. Snap your bill, paint who
            ate what, spin <strong className="text-zinc-200">Bill Roulette</strong>{" "}
            for dessert, and drop instant UPI payment links in your group chat.
          </p>

          <div className="flex flex-wrap items-center gap-3 pt-1">
            <motion.button
              whileHover={{ scale: 1.03 }}
              whileTap={{ scale: 0.95 }}
              type="button"
              onClick={onStartSplitting}
              className="btn-sheen inline-flex cursor-pointer items-center gap-2 rounded-2xl bg-gradient-to-r from-emerald-500 to-teal-500 px-5 py-3 text-sm font-extrabold text-zinc-950 shadow-lg shadow-emerald-500/25 transition hover:brightness-110"
            >
              Start Splitting
              <ArrowDown className="h-4 w-4" />
            </motion.button>

            <motion.button
              whileHover={{ scale: 1.03 }}
              whileTap={{ scale: 0.95 }}
              type="button"
              onClick={onLoadDemo}
              className="inline-flex cursor-pointer items-center gap-2 rounded-2xl border border-zinc-700/80 bg-zinc-900/80 px-5 py-3 text-sm font-bold text-white backdrop-blur-md transition hover:border-emerald-500/50 hover:bg-zinc-800"
            >
              <Wand2 className="h-4 w-4 text-emerald-400" />
              Try 1-Click Demo
            </motion.button>

            <motion.button
              whileHover={{ scale: 1.03 }}
              whileTap={{ scale: 0.95 }}
              type="button"
              onClick={onOpenRoulette}
              className="inline-flex cursor-pointer items-center gap-1.5 rounded-2xl border border-amber-500/35 bg-amber-500/10 px-4 py-3 text-sm font-bold text-amber-300 backdrop-blur-md transition hover:bg-amber-500/20"
            >
              <Dices className="h-4 w-4" />
              Roulette
            </motion.button>
          </div>
        </motion.div>

        {/* Right: 3D Mouse-Tilting Interactive Glass Receipt Preview */}
        <motion.div
          initial={{ opacity: 0, scale: 0.92, y: 16 }}
          animate={{ opacity: 1, scale: 1, y: 0 }}
          transition={{
            type: "spring",
            stiffness: 240,
            damping: 22,
            delay: 0.1,
          }}
          style={{ perspective: 1000 }}
          onMouseMove={(e) => {
            const rect = e.currentTarget.getBoundingClientRect();
            const x = (e.clientX - rect.left) / rect.width - 0.5;
            const y = (e.clientY - rect.top) / rect.height - 0.5;
            setTilt({ rx: -y * 14, ry: x * 16 });
          }}
          onMouseLeave={() => setTilt({ rx: 0, ry: 0 })}
          className="relative mx-auto w-full max-w-sm lg:col-span-5"
        >
          {/* Floating Status Pill Top-Right */}
          <div className="animate-float-slow pointer-events-none absolute -right-2 -top-3 z-20 inline-flex items-center gap-1.5 rounded-full border border-emerald-400/40 bg-zinc-950/90 px-3 py-1 text-[11px] font-bold text-emerald-300 shadow-xl backdrop-blur-md">
            <CheckCircle2 className="h-3.5 w-3.5 text-emerald-400" />
            UPI Ready &middot; ₹0.00 Drift
          </div>

          <motion.div
            animate={{ rotateX: tilt.rx, rotateY: tilt.ry }}
            transition={{ type: "spring", stiffness: 260, damping: 20 }}
            className="rounded-3xl border border-zinc-700/70 bg-gradient-to-br from-zinc-900/90 via-zinc-900/75 to-zinc-950/90 p-5 shadow-[0_24px_70px_rgba(0,0,0,0.65)] backdrop-blur-xl"
          >
            <div className="mb-3 flex items-center justify-between border-b border-dashed border-zinc-800 pb-3">
              <div>
                <p className="text-[10px] font-bold uppercase tracking-widest text-emerald-400">
                  LIVE SPLIT PREVIEW
                </p>
                <p className="text-sm font-extrabold text-white">
                  Spice Garden Cafe
                </p>
              </div>
              <span className="rounded-xl bg-emerald-500/15 px-2.5 py-1 font-mono text-xs font-extrabold text-emerald-300">
                ₹1,326.00
              </span>
            </div>

            <div className="space-y-2.5 text-xs">
              {[
                { dish: "Paneer Tikka Masala", price: "₹320", dots: ["bg-emerald-400", "bg-violet-400"] },
                { dish: "Veg Hakka Noodles ×2", price: "₹440", dots: ["bg-amber-400", "bg-rose-400"] },
                { dish: "Cold Coffee ×3", price: "₹360", dots: ["bg-emerald-400", "bg-amber-400", "bg-violet-400"] },
                { dish: "Garlic Naan ×4", price: "₹200", dots: ["bg-emerald-400", "bg-violet-400", "bg-amber-400", "bg-rose-400"] },
              ].map((row) => (
                <div
                  key={row.dish}
                  className="flex items-center justify-between rounded-xl border border-zinc-800/80 bg-zinc-950/60 px-3 py-2"
                >
                  <div className="flex items-center gap-2">
                    <div className="flex -space-x-1">
                      {row.dots.map((c, idx) => (
                        <span
                          key={idx}
                          className={`h-2.5 w-2.5 rounded-full ring-2 ring-zinc-950 ${c}`}
                        />
                      ))}
                    </div>
                    <span className="font-medium text-zinc-200">{row.dish}</span>
                  </div>
                  <span className="font-mono font-bold text-zinc-300">
                    {row.price}
                  </span>
                </div>
              ))}
            </div>

            {/* Animated Stacked Bar Inside Preview */}
            <div className="mt-4 flex h-2 w-full overflow-hidden rounded-full bg-zinc-800">
              <div className="h-full w-[32%] bg-emerald-500" />
              <div className="h-full w-[26%] bg-violet-500" />
              <div className="h-full w-[24%] bg-amber-500" />
              <div className="h-full w-[18%] bg-rose-500" />
            </div>
            <div className="mt-2 flex items-center justify-between text-[10px] text-zinc-400">
              <span>4 friends &middot; GST &amp; Discount auto-prorated</span>
              <span className="font-bold text-emerald-400">4/4 Paid ✓</span>
            </div>
          </motion.div>
        </motion.div>
      </div>

      {/* Stripe / Vercel Style Infinite Marquee Ticker */}
      <div className="relative overflow-hidden rounded-2xl border border-zinc-800/80 bg-zinc-950/60 py-2.5 backdrop-blur-md">
        <div className="animate-marquee flex items-center gap-6">
          {[...MARQUEE_ITEMS, ...MARQUEE_ITEMS].map((item, idx) => (
            <span
              key={idx}
              className="inline-flex shrink-0 items-center gap-2 text-xs font-semibold text-zinc-300"
            >
              <span className="h-1.5 w-1.5 rounded-full bg-emerald-400" />
              {item}
            </span>
          ))}
        </div>
      </div>

      {/* Scroll-Revealed 3-Card Bento Feature Strip */}
      <div className="grid gap-3 sm:grid-cols-3">
        {BENTO_CARDS.map((card, idx) => {
          const Icon = card.icon;
          return (
            <motion.div
              key={card.step}
              initial={{ opacity: 0, y: 18 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, amount: 0.25 }}
              transition={{
                type: "spring",
                stiffness: 280,
                damping: 24,
                delay: idx * 0.08,
              }}
              whileHover={{ y: -4 }}
              className={`rounded-3xl border bg-gradient-to-br p-4 backdrop-blur-md transition ${card.accent}`}
            >
              <div className="mb-2.5 flex items-center justify-between">
                <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-zinc-950/70">
                  <Icon className="h-4 w-4" />
                </span>
                <span className="font-mono text-xs font-extrabold opacity-60">
                  {card.step}
                </span>
              </div>
              <h3 className="text-sm font-extrabold text-white">{card.title}</h3>
              <p className="mt-1 text-xs leading-relaxed text-zinc-400">
                {card.desc}
              </p>
            </motion.div>
          );
        })}
      </div>
    </section>
  );
}