"use client";

import { useEffect, useRef, useState } from "react";
import { motion } from "motion/react";
import { Dices, Sparkles, X } from "lucide-react";
import { playFanfare, playPop, playTick } from "@/lib/fx";
import type { SplitBillItem, SplitParticipant } from "@/types/bill";

const WHEEL_COLORS = [
  "#10b981",
  "#8b5cf6",
  "#f59e0b",
  "#f43f5e",
  "#0ea5e9",
  "#ec4899",
  "#06b6d4",
  "#84cc16",
];

type RouletteMode = "payer" | "dish" | "all";

interface BillRouletteProps {
  participants: SplitParticipant[];
  items: SplitBillItem[];
  onPickPayer: (name: string) => void;
  onAssignItemToWinner: (itemId: string, participantId: string) => void;
  onAssignAllToWinner: (participantId: string) => void;
  onClose: () => void;
}

function polarToCartesian(cx: number, cy: number, r: number, angleDeg: number) {
  const rad = ((angleDeg - 90) * Math.PI) / 180;
  return {
    x: cx + r * Math.cos(rad),
    y: cy + r * Math.sin(rad),
  };
}

function describeWedge(
  cx: number,
  cy: number,
  r: number,
  startAngle: number,
  endAngle: number
) {
  const start = polarToCartesian(cx, cy, r, endAngle);
  const end = polarToCartesian(cx, cy, r, startAngle);
  const largeArc = endAngle - startAngle <= 180 ? "0" : "1";
  return [
    "M",
    cx,
    cy,
    "L",
    start.x,
    start.y,
    "A",
    r,
    r,
    0,
    largeArc,
    0,
    end.x,
    end.y,
    "Z",
  ].join(" ");
}

export default function BillRoulette({
  participants,
  items,
  onPickPayer,
  onAssignItemToWinner,
  onAssignAllToWinner,
  onClose,
}: BillRouletteProps) {
  const [mode, setMode] = useState<RouletteMode>(
    items.length > 0 ? "dish" : "payer"
  );
  const [selectedItemId, setSelectedItemId] = useState<string>(
    items[0]?.id ?? ""
  );
  const [rotation, setRotation] = useState(0);
  const [spinning, setSpinning] = useState(false);
  const [winner, setWinner] = useState<SplitParticipant | null>(null);
  const [applied, setApplied] = useState(false);
  const timersRef = useRef<number[]>([]);

  useEffect(() => {
    return () => {
      timersRef.current.forEach((id) => window.clearTimeout(id));
    };
  }, []);

  const canSpin = participants.length >= 2 && !spinning;
  const sliceAngle = 360 / Math.max(1, participants.length);

  function scheduleDeceleratingTicks() {
    timersRef.current.forEach((id) => window.clearTimeout(id));
    timersRef.current = [];

    // Schedule peg ticks that start rapid and slow down alongside the 4.2s wheel spin
    let elapsed = 40;
    const totalTicks = 28;
    for (let i = 0; i < totalTicks; i++) {
      const t = i / (totalTicks - 1);
      const step = 45 + Math.pow(t, 2.3) * 320;
      const timerId = window.setTimeout(() => {
        playTick();
      }, elapsed);
      timersRef.current.push(timerId);
      elapsed += step;
    }
  }

  function handleSpin() {
    if (!canSpin) return;
    setWinner(null);
    setApplied(false);
    setSpinning(true);

    const winnerIdx = Math.floor(Math.random() * participants.length);
    const chosen = participants[winnerIdx];

    const winnerCenter = winnerIdx * sliceAngle + sliceAngle / 2;
    const jitter = (Math.random() - 0.5) * sliceAngle * 0.45;
    const targetMod = (360 - ((winnerCenter + jitter + 360) % 360)) % 360;
    const currentMod = ((rotation % 360) + 360) % 360;
    const delta = (targetMod - currentMod + 360) % 360;

    setRotation((prev) => prev + 360 * 5 + delta);
    scheduleDeceleratingTicks();

    const finishId = window.setTimeout(() => {
      setSpinning(false);
      setWinner(chosen);
      playFanfare();
    }, 4300);
    timersRef.current.push(finishId);
  }

  function applyResult() {
    if (!winner) return;
    playPop(true);
    if (mode === "payer") {
      onPickPayer(winner.name);
    } else if (mode === "dish" && selectedItemId) {
      onAssignItemToWinner(selectedItemId, winner.id);
    } else if (mode === "all") {
      onAssignAllToWinner(winner.id);
    }
    setApplied(true);
  }

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4 backdrop-blur-sm"
      onClick={onClose}
    >
      <motion.div
        initial={{ opacity: 0, scale: 0.88, y: 20 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        exit={{ opacity: 0, scale: 0.9, y: 12 }}
        transition={{ type: "spring", stiffness: 360, damping: 26 }}
        className="w-full max-w-md rounded-3xl border border-zinc-800 bg-zinc-950 p-6 text-zinc-100 shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="mb-4 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-amber-500/20 text-amber-400">
              <Dices className="h-5 w-5" />
            </div>
            <div>
              <h3 className="text-base font-bold">Bill Roulette</h3>
              <p className="text-xs text-zinc-400">
                Let fate decide the squad&apos;s destiny
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="cursor-pointer rounded-lg p-1.5 text-zinc-400 hover:bg-zinc-800 hover:text-white"
            aria-label="Close roulette"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Mode Selector */}
        <div className="mb-4 grid grid-cols-3 gap-1.5 rounded-2xl bg-zinc-900 p-1 text-xs">
          <button
            type="button"
            disabled={items.length === 0}
            onClick={() => {
              playPop(true);
              setMode("dish");
              setApplied(false);
            }}
            className={`cursor-pointer rounded-xl py-2 font-semibold transition disabled:opacity-40 ${
              mode === "dish"
                ? "bg-amber-500 text-zinc-950"
                : "text-zinc-400 hover:text-white"
            }`}
          >
            1 Dish
          </button>
          <button
            type="button"
            onClick={() => {
              playPop(true);
              setMode("payer");
              setApplied(false);
            }}
            className={`cursor-pointer rounded-xl py-2 font-semibold transition ${
              mode === "payer"
                ? "bg-amber-500 text-zinc-950"
                : "text-zinc-400 hover:text-white"
            }`}
          >
            Card Payer
          </button>
          <button
            type="button"
            disabled={items.length === 0}
            onClick={() => {
              playPop(true);
              setMode("all");
              setApplied(false);
            }}
            className={`cursor-pointer rounded-xl py-2 font-semibold transition disabled:opacity-40 ${
              mode === "all"
                ? "bg-rose-500 text-white"
                : "text-zinc-400 hover:text-white"
            }`}
          >
            Full Bill!
          </button>
        </div>

        {mode === "dish" && items.length > 0 && (
          <div className="mb-4">
            <label className="mb-1 block text-[11px] font-medium uppercase tracking-wider text-zinc-400">
              Spinning for which dish?
            </label>
            <select
              value={selectedItemId}
              onChange={(e) => setSelectedItemId(e.target.value)}
              className="w-full rounded-xl border border-zinc-700 bg-zinc-900 px-3 py-2 text-sm text-zinc-100"
            >
              {items.map((item) => (
                <option key={item.id} value={item.id}>
                  {item.name || "Unnamed item"} (₹{item.totalPrice})
                </option>
              ))}
            </select>
          </div>
        )}

        {participants.length < 2 ? (
          <div className="my-8 rounded-2xl border border-zinc-800 bg-zinc-900/60 p-6 text-center text-sm text-zinc-400">
            Add at least <strong>2 friends</strong> to spin the Bill Roulette
            wheel!
          </div>
        ) : (
          <div className="relative my-5 flex flex-col items-center">
            <div className="z-10 -mb-2.5 h-0 w-0 border-l-[12px] border-r-[12px] border-t-[20px] border-l-transparent border-r-transparent border-t-white drop-shadow-[0_2px_8px_rgba(255,255,255,0.6)]" />

            <div className="relative h-60 w-60 rounded-full p-1 shadow-[0_0_40px_rgba(16,185,129,0.18)] ring-4 ring-zinc-800">
              <svg
                viewBox="0 0 200 200"
                className="h-full w-full"
                style={{
                  transform: `rotate(${rotation}deg)`,
                  transition: spinning
                    ? "transform 4.2s cubic-bezier(0.12, 0.85, 0.15, 1)"
                    : "none",
                }}
              >
                {participants.map((p, idx) => {
                  const start = idx * sliceAngle;
                  const end = start + sliceAngle;
                  const mid = start + sliceAngle / 2;
                  const labelPos = polarToCartesian(100, 100, 62, mid);
                  const color = WHEEL_COLORS[idx % WHEEL_COLORS.length];

                  return (
                    <g key={p.id}>
                      <path
                        d={describeWedge(100, 100, 98, start, end)}
                        fill={color}
                        stroke="#09090b"
                        strokeWidth="2"
                      />
                      <text
                        x={labelPos.x}
                        y={labelPos.y}
                        fill="#09090b"
                        fontSize={participants.length > 6 ? "9" : "11"}
                        fontWeight="800"
                        textAnchor="middle"
                        dominantBaseline="middle"
                        transform={`rotate(${mid}, ${labelPos.x}, ${labelPos.y})`}
                      >
                        {p.name.length > 10 ? `${p.name.slice(0, 9)}…` : p.name}
                      </text>
                    </g>
                  );
                })}
                <circle
                  cx="100"
                  cy="100"
                  r="16"
                  fill="#09090b"
                  stroke="#ffffff"
                  strokeWidth="3"
                />
              </svg>
            </div>
          </div>
        )}

        {winner && !spinning && (
          <motion.div
            initial={{ scale: 0.8, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            transition={{ type: "spring", stiffness: 420, damping: 20 }}
            className="mb-4 rounded-2xl border border-amber-500/40 bg-amber-500/10 p-3.5 text-center"
          >
            <p className="inline-flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-amber-300">
              <Sparkles className="h-3.5 w-3.5" />
              Fate Has Spoken
            </p>
            <p className="mt-1 text-lg font-extrabold text-white">
              {winner.name}
            </p>
            <p className="text-xs text-zinc-300">
              {mode === "payer"
                ? "pays the restaurant upfront & collects UPI!"
                : mode === "dish"
                ? "covers this dish on the split!"
                : "is treating the entire squad tonight!"}
            </p>

            {!applied ? (
              <motion.button
                whileTap={{ scale: 0.95 }}
                type="button"
                onClick={applyResult}
                className="mt-3 w-full cursor-pointer rounded-xl bg-emerald-500 py-2 text-xs font-bold text-zinc-950 transition hover:bg-emerald-400"
              >
                Apply to Bill
              </motion.button>
            ) : (
              <p className="mt-2 text-xs font-semibold text-emerald-400">
                Applied! Close to see the updated split.
              </p>
            )}
          </motion.div>
        )}

        <motion.button
          whileHover={{ scale: canSpin ? 1.02 : 1 }}
          whileTap={{ scale: canSpin ? 0.96 : 1 }}
          type="button"
          onClick={handleSpin}
          disabled={!canSpin}
          className="flex w-full cursor-pointer items-center justify-center gap-2 rounded-2xl bg-gradient-to-r from-amber-400 to-orange-500 py-3 text-sm font-extrabold text-zinc-950 shadow-lg shadow-amber-500/20 transition hover:brightness-110 disabled:opacity-50"
        >
          <Dices className={`h-4 w-4 ${spinning ? "animate-spin" : ""}`} />
          {spinning ? "Spinning..." : winner ? "Spin Again" : "Spin the Wheel!"}
        </motion.button>
      </motion.div>
    </motion.div>
  );
}