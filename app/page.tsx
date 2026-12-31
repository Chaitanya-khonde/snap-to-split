"use client";

import { useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { AnimatePresence, motion } from "motion/react";
import {
  AlertTriangle,
  ArrowRight,
  Crown,
  Dices,
  GripVertical,
  Loader2,
  Paintbrush,
  Plus,
  Receipt,
  RotateCcw,
  Sparkles,
  Trash2,
  Trophy,
  UserPlus,
  Users,
  Volume2,
  VolumeX,
  Zap,
} from "lucide-react";
import AnimatedRupee from "@/components/AnimatedRupee";
import BillRoulette from "@/components/BillRoulette";
import ReceiptUploader from "@/components/ReceiptUploader";
import SpotlightCard from "@/components/SpotlightCard";
import { isSoundMuted, playPop, setSoundMuted } from "@/lib/fx";
import { calculateSplit } from "@/lib/split-math";
import { formatINR, isValidUpiId } from "@/lib/upi";
import type {
  ParsedReceipt,
  SplitBillItem,
  SplitParticipant,
} from "@/types/bill";

const makeId = () => Math.random().toString(36).slice(2, 10);

const FRIEND_PALETTE = [
  {
    bg: "bg-emerald-500",
    soft: "bg-emerald-500/15 text-emerald-300 border-emerald-500/40",
    ring: "ring-emerald-400",
    bar: "#10b981",
  },
  {
    bg: "bg-violet-500",
    soft: "bg-violet-500/15 text-violet-300 border-violet-500/40",
    ring: "ring-violet-400",
    bar: "#8b5cf6",
  },
  {
    bg: "bg-amber-500",
    soft: "bg-amber-500/15 text-amber-300 border-amber-500/40",
    ring: "ring-amber-400",
    bar: "#f59e0b",
  },
  {
    bg: "bg-rose-500",
    soft: "bg-rose-500/15 text-rose-300 border-rose-500/40",
    ring: "ring-rose-400",
    bar: "#f43f5e",
  },
  {
    bg: "bg-sky-500",
    soft: "bg-sky-500/15 text-sky-300 border-sky-500/40",
    ring: "ring-sky-400",
    bar: "#0ea5e9",
  },
  {
    bg: "bg-pink-500",
    soft: "bg-pink-500/15 text-pink-300 border-pink-500/40",
    ring: "ring-pink-400",
    bar: "#ec4899",
  },
  {
    bg: "bg-cyan-500",
    soft: "bg-cyan-500/15 text-cyan-300 border-cyan-500/40",
    ring: "ring-cyan-400",
    bar: "#06b6d4",
  },
  {
    bg: "bg-lime-500",
    soft: "bg-lime-500/15 text-lime-300 border-lime-500/40",
    ring: "ring-lime-400",
    bar: "#84cc16",
  },
];

export default function HomePage() {
  const router = useRouter();

  const [merchantName, setMerchantName] = useState("");
  const [payerName, setPayerName] = useState("");
  const [payerUpiId, setPayerUpiId] = useState("");
  const [tax, setTax] = useState(0);
  const [discount, setDiscount] = useState(0);
  const [totalMismatch, setTotalMismatch] = useState(false);

  const [participants, setParticipants] = useState<SplitParticipant[]>([
    { id: "p1", name: "You" },
  ]);
  const [newFriend, setNewFriend] = useState("");
  const [activeBrushId, setActiveBrushId] = useState<string | null>(null);
  const [draggedFriendId, setDraggedFriendId] = useState<string | null>(null);
  const [dropTargetItemId, setDropTargetItemId] = useState<string | null>(null);

  const [items, setItems] = useState<SplitBillItem[]>([]);
  const [undoSnapshot, setUndoSnapshot] = useState<SplitBillItem[] | null>(
    null
  );
  const [showRoulette, setShowRoulette] = useState(false);
  const [muted, setMutedState] = useState(false);
  const [saving, setSaving] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);

  useEffect(() => {
    setMutedState(isSoundMuted());
  }, []);

  function toggleMute() {
    const next = !muted;
    setMutedState(next);
    setSoundMuted(next);
    if (!next) playPop(true);
  }

  const colorMap = useMemo(() => {
    const map = new Map<string, (typeof FRIEND_PALETTE)[number]>();
    participants.forEach((p, idx) => {
      map.set(p.id, FRIEND_PALETTE[idx % FRIEND_PALETTE.length]);
    });
    return map;
  }, [participants]);

  function handleParsedReceipt(receipt: ParsedReceipt) {
    setMerchantName(receipt.merchantName);
    setTax(receipt.tax);
    setDiscount(receipt.discount);
    setTotalMismatch(receipt.totalMismatch);
    setItems(
      receipt.items.map((item) => ({
        id: makeId(),
        name: item.name,
        quantity: item.quantity,
        totalPrice: item.totalPrice,
        assignments: [],
      }))
    );
    setUndoSnapshot(null);
    setFormError(null);
  }

  function addParticipant() {
    const trimmed = newFriend.trim();
    if (!trimmed) return;
    playPop(true);
    setParticipants((prev) => [...prev, { id: makeId(), name: trimmed }]);
    setNewFriend("");
  }

  function removeParticipant(id: string) {
    playPop(false);
    setParticipants((prev) => prev.filter((p) => p.id !== id));
    if (activeBrushId === id) setActiveBrushId(null);
    setItems((prev) =>
      prev.map((item) => ({
        ...item,
        assignments: item.assignments.filter((a) => a.participantId !== id),
      }))
    );
  }

  function addEmptyItem() {
    playPop(true);
    setItems((prev) => [
      ...prev,
      { id: makeId(), name: "", quantity: 1, totalPrice: 0, assignments: [] },
    ]);
  }

  function updateItem(
    id: string,
    field: "name" | "quantity" | "totalPrice",
    value: string | number
  ) {
    setItems((prev) =>
      prev.map((item) => (item.id === id ? { ...item, [field]: value } : item))
    );
  }

  function removeItem(id: string) {
    playPop(false);
    setItems((prev) => prev.filter((item) => item.id !== id));
  }

  function toggleAssignment(itemId: string, participantId: string) {
    const target = items.find((i) => i.id === itemId);
    const exists = target?.assignments.some(
      (a) => a.participantId === participantId
    );
    playPop(!exists);

    setItems((prev) =>
      prev.map((item) => {
        if (item.id !== itemId) return item;
        const hasPerson = item.assignments.some(
          (a) => a.participantId === participantId
        );
        return {
          ...item,
          assignments: hasPerson
            ? item.assignments.filter((a) => a.participantId !== participantId)
            : [...item.assignments, { participantId, shareWeight: 1 }],
        };
      })
    );
  }

  /** Cycle share multiplier 1x -> 2x -> 3x -> 1x for unequal sharing */
  function cyclePortionWeight(itemId: string, participantId: string) {
    playPop(true);
    setItems((prev) =>
      prev.map((item) => {
        if (item.id !== itemId) return item;
        return {
          ...item,
          assignments: item.assignments.map((a) => {
            if (a.participantId !== participantId) return a;
            const nextWeight = a.shareWeight >= 3 ? 1 : a.shareWeight + 1;
            return { ...a, shareWeight: nextWeight };
          }),
        };
      })
    );
  }

  /** Drop a dragged friend badge onto a dish card (adds them or increments their share) */
  function handleDropFriendOnItem(itemId: string, participantId: string) {
    playPop(true);
    setItems((prev) =>
      prev.map((item) => {
        if (item.id !== itemId) return item;
        const existing = item.assignments.find(
          (a) => a.participantId === participantId
        );
        if (!existing) {
          return {
            ...item,
            assignments: [
              ...item.assignments,
              { participantId, shareWeight: 1 },
            ],
          };
        }
        return {
          ...item,
          assignments: item.assignments.map((a) =>
            a.participantId === participantId
              ? { ...a, shareWeight: Math.min(5, a.shareWeight + 1) }
              : a
          ),
        };
      })
    );
  }

  function splitItemEqually(itemId: string) {
    playPop(true);
    setItems((prev) =>
      prev.map((item) =>
        item.id === itemId
          ? {
              ...item,
              assignments: participants.map((p) => ({
                participantId: p.id,
                shareWeight: 1,
              })),
            }
          : item
      )
    );
  }

  function splitEveryItemEqually() {
    playPop(true);
    setUndoSnapshot(items);
    setItems((prev) =>
      prev.map((item) => ({
        ...item,
        assignments: participants.map((p) => ({
          participantId: p.id,
          shareWeight: 1,
        })),
      }))
    );
  }

  function assignSingleItemToWinner(itemId: string, participantId: string) {
    setUndoSnapshot(items);
    setItems((prev) =>
      prev.map((item) =>
        item.id === itemId
          ? { ...item, assignments: [{ participantId, shareWeight: 1 }] }
          : item
      )
    );
  }

  function assignAllToWinner(participantId: string) {
    setUndoSnapshot(items);
    setItems((prev) =>
      prev.map((item) => ({
        ...item,
        assignments: [{ participantId, shareWeight: 1 }],
      }))
    );
  }

  const subtotal = useMemo(
    () => items.reduce((sum, item) => sum + (Number(item.totalPrice) || 0), 0),
    [items]
  );

  const grandTotal = useMemo(
    () => Math.max(0, subtotal + tax - discount),
    [subtotal, tax, discount]
  );

  const split = useMemo(
    () =>
      calculateSplit({
        items,
        participants,
        tax,
        discount,
        remainderParticipantId: participants[0]?.id,
      }),
    [items, participants, tax, discount]
  );

  const squadTitles = useMemo(() => {
    const map = new Map<string, string>();
    const nonZero = split.breakdowns.filter((b) => b.amountOwed > 0);
    if (nonZero.length < 2) return map;

    const sorted = [...nonZero].sort((a, b) => b.amountOwed - a.amountOwed);
    if (sorted[0].amountOwed > sorted[sorted.length - 1].amountOwed) {
      map.set(sorted[0].participantId, "Big Spender");
      map.set(sorted[sorted.length - 1].participantId, "Smart Saver");
    }

    let topSharedId: string | null = null;
    let topSharedCount = 0;
    for (const p of participants) {
      const count = items.filter(
        (i) =>
          i.assignments.length >= 2 &&
          i.assignments.some((a) => a.participantId === p.id)
      ).length;
      if (count > topSharedCount) {
        topSharedCount = count;
        topSharedId = p.id;
      }
    }
    if (topSharedId && topSharedCount > 0 && !map.has(topSharedId)) {
      map.set(topSharedId, "Team Player");
    }

    return map;
  }, [split.breakdowns, participants, items]);

  async function handleSaveBill() {
    setFormError(null);

    if (!merchantName.trim()) {
      return setFormError("Enter the restaurant or store name.");
    }
    if (!payerName.trim()) {
      return setFormError("Enter who paid the bill.");
    }
    if (!isValidUpiId(payerUpiId)) {
      return setFormError("Enter a valid UPI ID (for example: name@okaxis).");
    }
    if (items.length === 0) {
      return setFormError("Scan a receipt or add at least one item.");
    }
    if (items.some((item) => !item.name.trim())) {
      return setFormError("Every item must have a name.");
    }
    if (split.unassignedItemIds.length > 0) {
      return setFormError(
        `Assign all items first (${split.unassignedItemIds.length} unassigned).`
      );
    }

    try {
      setSaving(true);
      playPop(true);
      const res = await fetch("/api/bills", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          merchantName: merchantName.trim(),
          payerName: payerName.trim(),
          payerUpiId: payerUpiId.trim(),
          tax,
          discount,
          participants,
          items,
        }),
      });

      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || "Failed to save bill.");
      }

      router.push(`/bill/${data.id}`);
    } catch (err) {
      setFormError(err instanceof Error ? err.message : "Failed to save bill.");
    } finally {
      setSaving(false);
    }
  }

  const activeBrushFriend = participants.find((p) => p.id === activeBrushId);

  return (
    <main className="min-h-screen bg-[#070b11] bg-[radial-gradient(ellipse_at_top,_rgba(16,185,129,0.14),_transparent_55%),radial-gradient(ellipse_at_bottom_right,_rgba(139,92,246,0.12),_transparent_50%)] px-4 py-8 text-zinc-100">
      <div className="mx-auto max-w-3xl space-y-6">
        {/* Header */}
        <motion.header
          initial={{ opacity: 0, y: -12 }}
          animate={{ opacity: 1, y: 0 }}
          className="flex flex-wrap items-center justify-between gap-4"
        >
          <div className="flex items-center gap-3.5">
            <motion.div
              whileHover={{ rotate: -6, scale: 1.06 }}
              className="flex h-12 w-12 items-center justify-center rounded-2xl bg-gradient-to-br from-emerald-400 to-teal-600 text-zinc-950 shadow-lg shadow-emerald-500/25"
            >
              <Receipt className="h-6 w-6" />
            </motion.div>
            <div>
              <h1 className="text-2xl font-extrabold tracking-tight text-white">
                Snap-to-Split
              </h1>
              <p className="text-xs text-zinc-400 sm:text-sm">
                Laser-scan bills, drag or paint dishes, spin roulette &amp;
                settle via UPI.
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <motion.button
              whileTap={{ scale: 0.92 }}
              type="button"
              onClick={toggleMute}
              title={muted ? "Unmute sound effects" : "Mute sound effects"}
              className="inline-flex h-10 w-10 cursor-pointer items-center justify-center rounded-2xl border border-zinc-800 bg-zinc-900/80 text-zinc-300 transition hover:border-zinc-600 hover:text-white"
              aria-label={muted ? "Unmute sounds" : "Mute sounds"}
            >
              {muted ? (
                <VolumeX className="h-4 w-4 text-zinc-500" />
              ) : (
                <Volume2 className="h-4 w-4 text-emerald-400" />
              )}
            </motion.button>

            <motion.button
              whileHover={{ scale: 1.04 }}
              whileTap={{ scale: 0.94 }}
              type="button"
              onClick={() => {
                playPop(true);
                setShowRoulette(true);
              }}
              className="inline-flex cursor-pointer items-center gap-2 rounded-2xl border border-amber-500/40 bg-amber-500/15 px-4 py-2.5 text-xs font-bold text-amber-300 shadow-lg shadow-amber-500/10 transition hover:bg-amber-500/25"
            >
              <Dices className="h-4 w-4" />
              Bill Roulette
            </motion.button>
          </div>
        </motion.header>

        {/* Step 1: Laser Receipt Scanner */}
        <ReceiptUploader onParsed={handleParsedReceipt} />

        {/* Step 2: Bill & UPI Details */}
        <SpotlightCard>
          <h2 className="mb-4 text-xs font-bold uppercase tracking-widest text-emerald-400">
            1. Bill &amp; UPI Details
          </h2>
          <div className="grid gap-3 sm:grid-cols-3">
            <input
              type="text"
              placeholder="Merchant (e.g., Spice Garden)"
              value={merchantName}
              onChange={(e) => setMerchantName(e.target.value)}
              className="rounded-xl border border-zinc-700/80 bg-zinc-950/70 px-3.5 py-2.5 text-sm text-white placeholder-zinc-500 focus:border-emerald-500 focus:outline-none"
            />
            <input
              type="text"
              placeholder="Paid by (Your Name)"
              value={payerName}
              onChange={(e) => setPayerName(e.target.value)}
              className="rounded-xl border border-zinc-700/80 bg-zinc-950/70 px-3.5 py-2.5 text-sm text-white placeholder-zinc-500 focus:border-emerald-500 focus:outline-none"
            />
            <input
              type="text"
              placeholder="Your UPI ID (name@okaxis)"
              value={payerUpiId}
              onChange={(e) => setPayerUpiId(e.target.value)}
              className="rounded-xl border border-zinc-700/80 bg-zinc-950/70 px-3.5 py-2.5 font-mono text-sm text-white placeholder-zinc-500 focus:border-emerald-500 focus:outline-none"
            />
          </div>
        </SpotlightCard>

        {/* Step 3: Squad — Drag onto Dishes OR Tap for Paint Brush */}
        <SpotlightCard>
          <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
            <h2 className="flex items-center gap-2 text-xs font-bold uppercase tracking-widest text-emerald-400">
              <Users className="h-4 w-4" />
              2. Your Squad ({participants.length})
            </h2>
            <span className="text-[11px] text-zinc-400">
              Drag a friend onto a dish, or tap to turn on Paint Brush
            </span>
          </div>

          <div className="flex gap-2">
            <input
              type="text"
              placeholder="Add friend's name..."
              value={newFriend}
              onChange={(e) => setNewFriend(e.target.value)}
              onKeyDown={(e) => e.key === "Enter" && addParticipant()}
              className="flex-1 rounded-xl border border-zinc-700/80 bg-zinc-950/70 px-3.5 py-2.5 text-sm text-white placeholder-zinc-500 focus:border-emerald-500 focus:outline-none"
            />
            <motion.button
              whileTap={{ scale: 0.94 }}
              type="button"
              onClick={addParticipant}
              className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl bg-white px-4 py-2.5 text-sm font-bold text-zinc-950 transition hover:bg-zinc-200"
            >
              <UserPlus className="h-4 w-4" />
              Add
            </motion.button>
          </div>

          <div className="mt-4 flex flex-wrap gap-2">
            <AnimatePresence initial={false}>
              {participants.map((p) => {
                const palette = colorMap.get(p.id) ?? FRIEND_PALETTE[0];
                const isBrushing = activeBrushId === p.id;
                return (
                  <motion.div
                    key={p.id}
                    layout
                    initial={{ opacity: 0, scale: 0.7 }}
                    animate={{ opacity: 1, scale: 1 }}
                    exit={{ opacity: 0, scale: 0.6 }}
                    transition={{ type: "spring", stiffness: 420, damping: 24 }}
                  >
                    <div
                      draggable
                      onDragStart={(e) => {
                        e.dataTransfer.setData("text/plain", p.id);
                        e.dataTransfer.effectAllowed = "copy";
                        setDraggedFriendId(p.id);
                      }}
                      onDragEnd={() => {
                        setDraggedFriendId(null);
                        setDropTargetItemId(null);
                      }}
                      onClick={() => {
                        playPop(!isBrushing);
                        setActiveBrushId(isBrushing ? null : p.id);
                      }}
                      className={`inline-flex cursor-grab select-none items-center gap-1.5 rounded-full border px-3 py-1.5 text-xs font-semibold transition active:cursor-grabbing ${
                        isBrushing
                          ? `${palette.soft} scale-105 ring-2 ${palette.ring}`
                          : "border-zinc-700/80 bg-zinc-950/70 text-zinc-200 hover:border-zinc-500"
                      }`}
                    >
                      <GripVertical className="h-3 w-3 text-zinc-500" />
                      <span
                        className={`flex h-5 w-5 items-center justify-center rounded-full text-[10px] font-extrabold text-zinc-950 ${palette.bg}`}
                      >
                        {p.name.charAt(0).toUpperCase()}
                      </span>
                      <span>{p.name}</span>
                      {isBrushing && (
                        <Paintbrush className="h-3 w-3 animate-pulse" />
                      )}
                      {participants.length > 1 && (
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            removeParticipant(p.id);
                          }}
                          className="ml-0.5 cursor-pointer text-zinc-400 hover:text-rose-400"
                          aria-label={`Remove ${p.name}`}
                        >
                          &times;
                        </button>
                      )}
                    </div>
                  </motion.div>
                );
              })}
            </AnimatePresence>
          </div>
        </SpotlightCard>

        {/* Step 4: Items, Print-Out Cascade, Drag Targets & 1x/2x/3x Portions */}
        <SpotlightCard>
          <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
            <div>
              <h2 className="text-xs font-bold uppercase tracking-widest text-emerald-400">
                3. Items &amp; Paint-to-Split
              </h2>
              <p className="mt-0.5 text-[11px] text-zinc-500">
                Tap a selected friend&apos;s{" "}
                <strong className="text-zinc-300">1&times;</strong> pill to bump
                to <strong className="text-zinc-300">2&times; / 3&times;</strong>{" "}
                portions
              </p>
            </div>
            <div className="flex items-center gap-2">
              {items.length > 0 && participants.length > 1 && (
                <motion.button
                  whileTap={{ scale: 0.94 }}
                  type="button"
                  onClick={splitEveryItemEqually}
                  className="inline-flex cursor-pointer items-center gap-1 rounded-xl border border-emerald-500/30 bg-emerald-500/10 px-3 py-1.5 text-xs font-semibold text-emerald-300 hover:bg-emerald-500/20"
                >
                  <Zap className="h-3.5 w-3.5" />
                  Split All Equally
                </motion.button>
              )}
              <motion.button
                whileTap={{ scale: 0.94 }}
                type="button"
                onClick={addEmptyItem}
                className="inline-flex cursor-pointer items-center gap-1 rounded-xl border border-zinc-700 bg-zinc-950/70 px-3 py-1.5 text-xs font-semibold text-zinc-200 hover:border-zinc-500"
              >
                <Plus className="h-3.5 w-3.5" />
                Add Item
              </motion.button>
            </div>
          </div>

          <AnimatePresence>
            {activeBrushFriend && (
              <motion.div
                initial={{ opacity: 0, height: 0 }}
                animate={{ opacity: 1, height: "auto" }}
                exit={{ opacity: 0, height: 0 }}
                className="mb-4 overflow-hidden"
              >
                <div className="flex items-center justify-between rounded-2xl border border-emerald-500/30 bg-emerald-500/10 px-3.5 py-2 text-xs text-emerald-200">
                  <span className="flex items-center gap-2">
                    <Paintbrush className="h-3.5 w-3.5" />
                    <strong>Brush Active:</strong> Tap any dish card below to
                    stamp/unstamp <strong>{activeBrushFriend.name}</strong>.
                  </span>
                  <button
                    type="button"
                    onClick={() => setActiveBrushId(null)}
                    className="cursor-pointer font-bold text-emerald-400 hover:underline"
                  >
                    Done
                  </button>
                </div>
              </motion.div>
            )}
          </AnimatePresence>

          <AnimatePresence>
            {undoSnapshot && (
              <motion.div
                initial={{ opacity: 0, y: -6 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -6 }}
                className="mb-4 flex items-center justify-between rounded-2xl border border-amber-500/30 bg-amber-500/10 px-3.5 py-2 text-xs text-amber-200"
              >
                <span>Assignments updated quickly!</span>
                <button
                  type="button"
                  onClick={() => {
                    playPop(false);
                    setItems(undoSnapshot);
                    setUndoSnapshot(null);
                  }}
                  className="inline-flex cursor-pointer items-center gap-1 font-bold text-amber-300 hover:underline"
                >
                  <RotateCcw className="h-3.5 w-3.5" />
                  Undo
                </button>
              </motion.div>
            )}
          </AnimatePresence>

          {totalMismatch && (
            <div className="mb-4 flex items-center gap-2 rounded-2xl border border-amber-500/30 bg-amber-500/10 px-3.5 py-2.5 text-xs text-amber-300">
              <AlertTriangle className="h-4 w-4 shrink-0" />
              OCR totals didn&apos;t match the printed grand total—double-check
              the prices below.
            </div>
          )}

          {items.length === 0 ? (
            <p className="py-8 text-center text-sm text-zinc-500">
              Scan a receipt above or click{" "}
              <strong className="text-zinc-300">Add Item</strong> to start
              painting dishes.
            </p>
          ) : (
            <div className="space-y-3">
              <AnimatePresence initial={false}>
                {items.map((item, idx) => {
                  const isUnassigned = item.assignments.length === 0;
                  const activeAssigned = activeBrushId
                    ? item.assignments.some(
                        (a) => a.participantId === activeBrushId
                      )
                    : false;
                  const isDropTarget = dropTargetItemId === item.id;
                  const draggedPalette = draggedFriendId
                    ? colorMap.get(draggedFriendId)
                    : undefined;

                  return (
                    <motion.div
                      key={item.id}
                      layout
                      initial={{ opacity: 0, y: -16, scale: 0.97 }}
                      animate={{ opacity: 1, y: 0, scale: 1 }}
                      exit={{ opacity: 0, x: 30, scale: 0.95 }}
                      transition={{
                        type: "spring",
                        stiffness: 340,
                        damping: 26,
                        delay: Math.min(idx * 0.055, 0.35),
                      }}
                      onDragOver={(e) => {
                        e.preventDefault();
                        e.dataTransfer.dropEffect = "copy";
                        if (dropTargetItemId !== item.id) {
                          setDropTargetItemId(item.id);
                        }
                      }}
                      onDragLeave={() => {
                        if (dropTargetItemId === item.id) {
                          setDropTargetItemId(null);
                        }
                      }}
                      onDrop={(e) => {
                        e.preventDefault();
                        const friendId =
                          e.dataTransfer.getData("text/plain") ||
                          draggedFriendId;
                        setDropTargetItemId(null);
                        setDraggedFriendId(null);
                        if (friendId) {
                          handleDropFriendOnItem(item.id, friendId);
                        }
                      }}
                      onClick={() => {
                        if (activeBrushId) {
                          toggleAssignment(item.id, activeBrushId);
                        }
                      }}
                      style={
                        isDropTarget && draggedPalette
                          ? {
                              borderColor: draggedPalette.bar,
                              boxShadow: `0 0 24px ${draggedPalette.bar}44`,
                            }
                          : undefined
                      }
                      className={`rounded-2xl border p-3.5 transition-all ${
                        activeBrushId ? "cursor-pointer hover:scale-[1.01]" : ""
                      } ${
                        isDropTarget
                          ? "scale-[1.015] bg-zinc-900"
                          : activeAssigned
                          ? "border-emerald-500/60 bg-emerald-500/10"
                          : isUnassigned
                          ? "border-amber-500/40 bg-amber-500/5"
                          : "border-zinc-800 bg-zinc-950/60"
                      }`}
                    >
                      <div
                        className="grid grid-cols-12 items-center gap-2"
                        onClick={(e) => {
                          if (activeBrushId) e.stopPropagation();
                        }}
                      >
                        <input
                          type="text"
                          placeholder="Item name"
                          value={item.name}
                          onChange={(e) =>
                            updateItem(item.id, "name", e.target.value)
                          }
                          className="col-span-6 rounded-xl border border-zinc-800 bg-zinc-900/80 px-2.5 py-1.5 text-sm font-medium text-white focus:border-emerald-500 focus:outline-none"
                        />
                        <input
                          type="number"
                          min={1}
                          value={item.quantity}
                          onChange={(e) =>
                            updateItem(
                              item.id,
                              "quantity",
                              Math.max(1, Number(e.target.value) || 1)
                            )
                          }
                          className="col-span-2 rounded-xl border border-zinc-800 bg-zinc-900/80 px-2 py-1.5 text-center text-sm text-zinc-200 focus:border-emerald-500 focus:outline-none"
                          title="Quantity"
                        />
                        <input
                          type="number"
                          min={0}
                          step="0.01"
                          value={item.totalPrice}
                          onChange={(e) =>
                            updateItem(
                              item.id,
                              "totalPrice",
                              Math.max(0, Number(e.target.value) || 0)
                            )
                          }
                          className="col-span-3 rounded-xl border border-zinc-800 bg-zinc-900/80 px-2.5 py-1.5 text-right text-sm font-bold text-emerald-300 focus:border-emerald-500 focus:outline-none"
                          title="Line total in INR"
                        />
                        <button
                          type="button"
                          onClick={() => removeItem(item.id)}
                          className="col-span-1 flex cursor-pointer justify-center text-zinc-500 hover:text-rose-400"
                          aria-label="Delete item"
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      </div>

                      <div className="mt-3 flex flex-wrap items-center gap-1.5">
                        {participants.map((p) => {
                          const palette =
                            colorMap.get(p.id) ?? FRIEND_PALETTE[0];
                          const assignment = item.assignments.find(
                            (a) => a.participantId === p.id
                          );
                          const selected = Boolean(assignment);

                          return (
                            <motion.div
                              key={p.id}
                              whileTap={{ scale: 0.93 }}
                              className={`inline-flex items-center overflow-hidden rounded-full border text-xs font-semibold transition ${
                                selected
                                  ? `${palette.soft}`
                                  : "border-zinc-800 bg-zinc-900 text-zinc-400 hover:border-zinc-600 hover:text-zinc-200"
                              }`}
                            >
                              <button
                                type="button"
                                onClick={(e) => {
                                  e.stopPropagation();
                                  toggleAssignment(item.id, p.id);
                                }}
                                className="inline-flex cursor-pointer items-center gap-1.5 px-3 py-1"
                              >
                                <span
                                  className={`h-2 w-2 rounded-full ${
                                    selected ? palette.bg : "bg-zinc-600"
                                  }`}
                                />
                                {p.name}
                              </button>

                              {selected && assignment && (
                                <button
                                  type="button"
                                  title="Tap to change share weight (1x, 2x, 3x)"
                                  onClick={(e) => {
                                    e.stopPropagation();
                                    cyclePortionWeight(item.id, p.id);
                                  }}
                                  className="cursor-pointer border-l border-current/25 bg-black/25 px-2 py-1 text-[10px] font-extrabold hover:bg-black/45"
                                >
                                  {assignment.shareWeight}&times;
                                </button>
                              )}
                            </motion.div>
                          );
                        })}

                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            splitItemEqually(item.id);
                          }}
                          className="ml-auto cursor-pointer text-xs font-semibold text-emerald-400 hover:underline"
                        >
                          Split all
                        </button>
                      </div>
                    </motion.div>
                  );
                })}
              </AnimatePresence>
            </div>
          )}

          {/* Tax & Discount */}
          <div className="mt-5 grid grid-cols-2 gap-3 border-t border-zinc-800 pt-4">
            <label className="text-xs font-medium text-zinc-400">
              Tax / GST / Charges (₹)
              <input
                type="number"
                min={0}
                step="0.01"
                value={tax}
                onChange={(e) =>
                  setTax(Math.max(0, Number(e.target.value) || 0))
                }
                className="mt-1.5 w-full rounded-xl border border-zinc-700/80 bg-zinc-950/70 px-3 py-2 text-sm text-white focus:border-emerald-500 focus:outline-none"
              />
            </label>
            <label className="text-xs font-medium text-zinc-400">
              Discount (₹)
              <input
                type="number"
                min={0}
                step="0.01"
                value={discount}
                onChange={(e) =>
                  setDiscount(Math.max(0, Number(e.target.value) || 0))
                }
                className="mt-1.5 w-full rounded-xl border border-zinc-700/80 bg-zinc-950/70 px-3 py-2 text-sm text-white focus:border-emerald-500 focus:outline-none"
              />
            </label>
          </div>
        </SpotlightCard>

        {/* Step 5: Live Split Bar, Rolling Rupee Counters & Squad Titles */}
        <SpotlightCard>
          <div className="mb-3 flex items-center justify-between">
            <h2 className="text-xs font-bold uppercase tracking-widest text-emerald-400">
              4. Live Breakdown
            </h2>
            <span className="text-base font-extrabold text-white">
              Total: <AnimatedRupee value={grandTotal} />
            </span>
          </div>

          {grandTotal > 0 && (
            <div className="mb-4 flex h-3 w-full overflow-hidden rounded-full bg-zinc-800">
              {split.breakdowns.map((b) => {
                const palette =
                  colorMap.get(b.participantId) ?? FRIEND_PALETTE[0];
                const pct = Math.min(100, (b.amountOwed / grandTotal) * 100);
                if (pct <= 0) return null;
                return (
                  <motion.div
                    key={b.participantId}
                    layout
                    animate={{ width: `${pct}%` }}
                    transition={{ type: "spring", stiffness: 260, damping: 28 }}
                    style={{ backgroundColor: palette.bar }}
                    className="h-full"
                    title={`${b.name}: ${formatINR(b.amountOwed)}`}
                  />
                );
              })}
            </div>
          )}

          <div className="divide-y divide-zinc-800/80">
            <AnimatePresence initial={false}>
              {split.breakdowns.map((b) => {
                const palette =
                  colorMap.get(b.participantId) ?? FRIEND_PALETTE[0];
                const title = squadTitles.get(b.participantId);
                const pct =
                  grandTotal > 0
                    ? Math.round((b.amountOwed / grandTotal) * 100)
                    : 0;

                return (
                  <motion.div
                    key={b.participantId}
                    layout
                    initial={{ opacity: 0, y: 6 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: -6 }}
                    className="flex items-center justify-between py-3 text-sm"
                  >
                    <div className="flex items-center gap-3">
                      <span
                        className={`flex h-9 w-9 items-center justify-center rounded-xl text-xs font-extrabold text-zinc-950 ${palette.bg}`}
                      >
                        {b.name.charAt(0).toUpperCase()}
                      </span>
                      <div>
                        <div className="flex flex-wrap items-center gap-2">
                          <p className="font-bold text-white">{b.name}</p>
                          {title && (
                            <motion.span
                              initial={{ scale: 0.7, opacity: 0 }}
                              animate={{ scale: 1, opacity: 1 }}
                              className="inline-flex items-center gap-1 rounded-full bg-amber-500/15 px-2 py-0.5 text-[10px] font-bold text-amber-300"
                            >
                              {title === "Big Spender" ? (
                                <Crown className="h-3 w-3" />
                              ) : title === "Smart Saver" ? (
                                <Sparkles className="h-3 w-3" />
                              ) : (
                                <Trophy className="h-3 w-3" />
                              )}
                              {title}
                            </motion.span>
                          )}
                        </div>
                        <p className="text-xs text-zinc-400">
                          Items {formatINR(b.subtotal)} + Tax/Disc{" "}
                          {formatINR(b.taxDiscountShare)} &middot; {pct}%
                        </p>
                      </div>
                    </div>
                    <AnimatedRupee
                      value={b.amountOwed}
                      className="text-base font-extrabold text-emerald-400 tabular-nums"
                    />
                  </motion.div>
                );
              })}
            </AnimatePresence>
          </div>

          {split.unassignedItemIds.length > 0 && (
            <p className="mt-3 text-xs font-semibold text-amber-400">
              Unassigned items left: {formatINR(split.unassignedTotal)}
            </p>
          )}

          {formError && (
            <p className="mt-3 rounded-xl border border-red-500/30 bg-red-500/10 px-3.5 py-2.5 text-xs font-medium text-red-300">
              {formError}
            </p>
          )}

          <motion.button
            whileHover={{ scale: 1.01 }}
            whileTap={{ scale: 0.98 }}
            type="button"
            onClick={handleSaveBill}
            disabled={saving}
            className="mt-5 flex w-full cursor-pointer items-center justify-center gap-2 rounded-2xl bg-gradient-to-r from-emerald-500 to-teal-500 py-3.5 text-sm font-extrabold text-zinc-950 shadow-lg shadow-emerald-500/20 transition hover:brightness-110 disabled:opacity-60"
          >
            {saving ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin" />
                Creating shareable split...
              </>
            ) : (
              <>
                Create Shareable Split &amp; UPI Links
                <ArrowRight className="h-4 w-4" />
              </>
            )}
          </motion.button>
        </SpotlightCard>
      </div>

      <AnimatePresence>
        {showRoulette && (
          <BillRoulette
            participants={participants}
            items={items}
            onPickPayer={(name) => setPayerName(name)}
            onAssignItemToWinner={assignSingleItemToWinner}
            onAssignAllToWinner={assignAllToWinner}
            onClose={() => setShowRoulette(false)}
          />
        )}
      </AnimatePresence>
    </main>
  );
}