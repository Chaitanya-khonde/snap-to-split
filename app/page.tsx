"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { AnimatePresence, motion } from "motion/react";
import {
  AlertTriangle,
  ArrowRight,
  Bookmark,
  BookmarkPlus,
  Calculator,
  Car,
  Coffee,
  Crown,
  Dices,
  Film,
  GripVertical,
  History,
  Image as ImageIcon,
  Loader2,
  Paintbrush,
  Palette,
  PartyPopper,
  Percent,
  Plus,
  Receipt,
  RotateCcw,
  ShoppingBag,
  Sliders,
  Sparkles,
  Trash2,
  Trophy,
  Upload,
  UserPlus,
  Users,
  Utensils,
  Volume2,
  VolumeX,
  X,
  Zap,
} from "lucide-react";
import {
  getSavedTheme,
  saveTheme,
  THEMES,
  type ThemeKey,
} from "@/components/AmbientBackground";
import AnimatedRupee from "@/components/AnimatedRupee";
import BillRoulette from "@/components/BillRoulette";
import CinematicBackdrop, {
  type BackdropMode,
} from "@/components/CinematicBackdrop";
import ClickSparks, { triggerSparks } from "@/components/ClickSparks";
import HeroShowcase from "@/components/HeroShowcase";
import ReceiptUploader from "@/components/ReceiptUploader";
import SpotlightCard from "@/components/SpotlightCard";
import { isSoundMuted, playPop, playScanComplete, setSoundMuted } from "@/lib/fx";
import { calculateSplit } from "@/lib/split-math";
import { formatINR, isValidUpiId } from "@/lib/upi";
import type {
  ParsedReceipt,
  SplitBillItem,
  SplitParticipant,
} from "@/types/bill";

const makeId = () => Math.random().toString(36).slice(2, 10);

const ME_STORAGE_KEY = "snap-to-split-me";
const SQUADS_STORAGE_KEY = "snap-to-split-squads";
const HISTORY_STORAGE_KEY = "snap-to-split-history";
const BACKDROP_STORAGE_KEY = "snap-to-split-backdrop";

interface SavedSquad {
  id: string;
  label: string;
  names: string[];
}

interface RecentBill {
  id: string;
  merchantName: string;
  grandTotal: number;
  friendCount: number;
  createdAt: string;
}

const OCCASIONS = [
  { id: "Dinner", icon: Utensils },
  { id: "Cafe", icon: Coffee },
  { id: "Road Trip", icon: Car },
  { id: "Party", icon: PartyPopper },
  { id: "Groceries", icon: ShoppingBag },
] as const;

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
  const workspaceRef = useRef<HTMLDivElement | null>(null);
  const bgFileInputRef = useRef<HTMLInputElement | null>(null);

  // Visual / Backdrop Studio state
  const [theme, setTheme] = useState<ThemeKey>("emerald");
  const [backdropMode, setBackdropMode] = useState<BackdropMode>("media");
  const [customMediaUrl, setCustomMediaUrl] = useState<string | null>(null);
  const [customMediaType, setCustomMediaType] = useState<"video" | "image">(
    "video"
  );
  const [overlayDim, setOverlayDim] = useState(0.58);
  const [showBackdropStudio, setShowBackdropStudio] = useState(false);

  // Workspace mode & bill fields
  const [splitMode, setSplitMode] = useState<"itemized" | "quick">("itemized");
  const [quickAmount, setQuickAmount] = useState<number>(0);
  const [occasion, setOccasion] = useState<string>("Dinner");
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

  const [savedSquads, setSavedSquads] = useState<SavedSquad[]>([]);
  const [savingSquadMode, setSavingSquadMode] = useState(false);
  const [squadLabel, setSquadLabel] = useState("");

  const [recentBills, setRecentBills] = useState<RecentBill[]>([]);
  const [showHistory, setShowHistory] = useState(false);

  const [items, setItems] = useState<SplitBillItem[]>([]);
  const [undoSnapshot, setUndoSnapshot] = useState<SplitBillItem[] | null>(
    null
  );
  const [showRoulette, setShowRoulette] = useState(false);
  const [muted, setMutedState] = useState(false);
  const [saving, setSaving] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);

  // Hydrate saved settings safely via requestAnimationFrame (zero ESLint warnings)
  useEffect(() => {
    const frameId = window.requestAnimationFrame(() => {
      setTheme(getSavedTheme());
      setMutedState(isSoundMuted());

      try {
        const savedBackdrop = window.localStorage.getItem(BACKDROP_STORAGE_KEY);
        if (
          savedBackdrop === "cyber" ||
          savedBackdrop === "aurora" ||
          savedBackdrop === "particles" ||
          savedBackdrop === "media"
        ) {
          setBackdropMode(savedBackdrop);
        }

        const savedMe = window.localStorage.getItem(ME_STORAGE_KEY);
        if (savedMe) {
          const parsed = JSON.parse(savedMe) as {
            payerName?: string;
            payerUpiId?: string;
          };
          if (parsed.payerName) setPayerName(parsed.payerName);
          if (parsed.payerUpiId) setPayerUpiId(parsed.payerUpiId);
        }

        const squadsRaw = window.localStorage.getItem(SQUADS_STORAGE_KEY);
        if (squadsRaw) setSavedSquads(JSON.parse(squadsRaw) as SavedSquad[]);

        const historyRaw = window.localStorage.getItem(HISTORY_STORAGE_KEY);
        if (historyRaw) setRecentBills(JSON.parse(historyRaw) as RecentBill[]);
      } catch {
        // Ignore malformed localStorage
      }
    });

    return () => window.cancelAnimationFrame(frameId);
  }, []);

  useEffect(() => {
    if (!payerName && !payerUpiId) return;
    try {
      window.localStorage.setItem(
        ME_STORAGE_KEY,
        JSON.stringify({ payerName, payerUpiId })
      );
    } catch {
      // Ignore storage quota errors
    }
  }, [payerName, payerUpiId]);

  function selectBackdropMode(next: BackdropMode) {
    playPop(true);
    setBackdropMode(next);
    try {
      window.localStorage.setItem(BACKDROP_STORAGE_KEY, next);
    } catch {
      // Ignore
    }
  }

  function handleCustomBackdropUpload(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    const isVideo = file.type.startsWith("video/");
    const objectUrl = URL.createObjectURL(file);
    setCustomMediaType(isVideo ? "video" : "image");
    setCustomMediaUrl(objectUrl);
    selectBackdropMode("media");
    e.target.value = "";
  }

  function cycleTheme(e: React.MouseEvent) {
    const order: ThemeKey[] = ["emerald", "sunset", "violet"];
    const next = order[(order.indexOf(theme) + 1) % order.length];
    setTheme(next);
    saveTheme(next);
    playPop(true);
    triggerSparks(
      e.clientX,
      e.clientY,
      next === "emerald" ? "#10b981" : next === "sunset" ? "#f59e0b" : "#8b5cf6"
    );
  }

  function toggleMute() {
    const next = !muted;
    setMutedState(next);
    setSoundMuted(next);
    if (!next) playPop(true);
  }

  function scrollToWorkspace() {
    playPop(true);
    workspaceRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
  }

  function handleLoadDemoBill(e: React.MouseEvent) {
    playScanComplete();
    triggerSparks(e.clientX, e.clientY, "#10b981");
    setSplitMode("itemized");
    setOccasion("Cafe");
    setMerchantName("Spice Garden Cafe");
    if (!payerName) setPayerName("You");
    if (!payerUpiId) setPayerUpiId("demo@okaxis");
    setTax(66);
    setDiscount(60);
    setTotalMismatch(false);

    const demoFriends: SplitParticipant[] = [
      { id: "p1", name: "You" },
      { id: "p2", name: "Aarav" },
      { id: "p3", name: "Riya" },
      { id: "p4", name: "Kabir" },
    ];
    setParticipants(demoFriends);

    setItems([
      {
        id: makeId(),
        name: "Paneer Tikka Masala",
        quantity: 1,
        totalPrice: 320,
        assignments: [
          { participantId: "p1", shareWeight: 1 },
          { participantId: "p2", shareWeight: 1 },
        ],
      },
      {
        id: makeId(),
        name: "Veg Hakka Noodles",
        quantity: 2,
        totalPrice: 440,
        assignments: [
          { participantId: "p3", shareWeight: 1 },
          { participantId: "p4", shareWeight: 1 },
        ],
      },
      {
        id: makeId(),
        name: "Cold Coffee",
        quantity: 3,
        totalPrice: 360,
        assignments: [
          { participantId: "p1", shareWeight: 1 },
          { participantId: "p2", shareWeight: 1 },
          { participantId: "p3", shareWeight: 1 },
        ],
      },
      {
        id: makeId(),
        name: "Garlic Naan",
        quantity: 4,
        totalPrice: 200,
        assignments: demoFriends.map((f) => ({
          participantId: f.id,
          shareWeight: 1,
        })),
      },
    ]);
    setFormError(null);
    workspaceRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
  }

  const colorMap = useMemo(() => {
    const map = new Map<string, (typeof FRIEND_PALETTE)[number]>();
    participants.forEach((p, idx) => {
      map.set(p.id, FRIEND_PALETTE[idx % FRIEND_PALETTE.length]);
    });
    return map;
  }, [participants]);

  function syncQuickModeItem(
    amount: number,
    currentParticipants: SplitParticipant[],
    currentOccasion: string
  ) {
    if (amount <= 0) {
      setItems([]);
      return;
    }
    setItems([
      {
        id: "quick-equal-item",
        name: `${currentOccasion} Shared Total`,
        quantity: 1,
        totalPrice: amount,
        assignments: currentParticipants.map((p) => ({
          participantId: p.id,
          shareWeight: 1,
        })),
      },
    ]);
  }

  function handleParsedReceipt(receipt: ParsedReceipt) {
    setSplitMode("itemized");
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
    const next = [...participants, { id: makeId(), name: trimmed }];
    setParticipants(next);
    setNewFriend("");
    if (splitMode === "quick" && quickAmount > 0) {
      syncQuickModeItem(quickAmount, next, occasion);
    }
  }

  function removeParticipant(id: string) {
    playPop(false);
    const next = participants.filter((p) => p.id !== id);
    setParticipants(next);
    if (activeBrushId === id) setActiveBrushId(null);
    if (splitMode === "quick" && quickAmount > 0) {
      syncQuickModeItem(quickAmount, next, occasion);
    } else {
      setItems((prev) =>
        prev.map((item) => ({
          ...item,
          assignments: item.assignments.filter((a) => a.participantId !== id),
        }))
      );
    }
  }

  function saveCurrentSquad() {
    const label = squadLabel.trim();
    if (!label || participants.length < 2) return;
    playPop(true);
    const next: SavedSquad[] = [
      { id: makeId(), label, names: participants.map((p) => p.name) },
      ...savedSquads.filter(
        (s) => s.label.toLowerCase() !== label.toLowerCase()
      ),
    ].slice(0, 6);

    setSavedSquads(next);
    window.localStorage.setItem(SQUADS_STORAGE_KEY, JSON.stringify(next));
    setSquadLabel("");
    setSavingSquadMode(false);
  }

  function loadSquadPreset(squad: SavedSquad, e: React.MouseEvent) {
    playPop(true);
    triggerSparks(e.clientX, e.clientY, "#10b981");
    const next = squad.names.map((name) => ({ id: makeId(), name }));
    setParticipants(next);
    setActiveBrushId(null);
    if (splitMode === "quick" && quickAmount > 0) {
      syncQuickModeItem(quickAmount, next, occasion);
    } else {
      setItems((prev) => prev.map((item) => ({ ...item, assignments: [] })));
    }
  }

  function deleteSquadPreset(id: string) {
    playPop(false);
    const next = savedSquads.filter((s) => s.id !== id);
    setSavedSquads(next);
    window.localStorage.setItem(SQUADS_STORAGE_KEY, JSON.stringify(next));
  }

  function deleteRecentBill(id: string) {
    playPop(false);
    const next = recentBills.filter((b) => b.id !== id);
    setRecentBills(next);
    window.localStorage.setItem(HISTORY_STORAGE_KEY, JSON.stringify(next));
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

  function toggleAssignment(
    itemId: string,
    participantId: string,
    e?: React.MouseEvent
  ) {
    const target = items.find((i) => i.id === itemId);
    const exists = target?.assignments.some(
      (a) => a.participantId === participantId
    );
    playPop(!exists);
    if (!exists && e) {
      const palette = colorMap.get(participantId);
      triggerSparks(e.clientX, e.clientY, palette?.bar ?? "#10b981");
    }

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

  function cyclePortionWeight(
    itemId: string,
    participantId: string,
    e: React.MouseEvent
  ) {
    playPop(true);
    const palette = colorMap.get(participantId);
    triggerSparks(e.clientX, e.clientY, palette?.bar ?? "#f59e0b");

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

  function handleDropFriendOnItem(
    itemId: string,
    participantId: string,
    e: React.DragEvent
  ) {
    playPop(true);
    const palette = colorMap.get(participantId);
    triggerSparks(e.clientX, e.clientY, palette?.bar ?? "#10b981");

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

  function splitItemEqually(itemId: string, e: React.MouseEvent) {
    playPop(true);
    triggerSparks(e.clientX, e.clientY, "#10b981");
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

  function splitEveryItemEqually(e: React.MouseEvent) {
    playPop(true);
    triggerSparks(e.clientX, e.clientY, "#10b981");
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

  function applyQuickTaxPercent(percent: number, e: React.MouseEvent) {
    if (subtotal <= 0) return;
    playPop(true);
    triggerSparks(e.clientX, e.clientY, "#10b981");
    setTax(Math.round(subtotal * percent) / 100);
  }

  function addTipPercent(percent: number, e: React.MouseEvent) {
    if (subtotal <= 0) return;
    playPop(true);
    triggerSparks(e.clientX, e.clientY, "#f59e0b");
    const extra = Math.round(subtotal * percent) / 100;
    setTax((prev) => Math.round((prev + extra) * 100) / 100);
  }

  function roundUpGrandTotal(e: React.MouseEvent) {
    if (grandTotal <= 0) return;
    playPop(true);
    triggerSparks(e.clientX, e.clientY, "#8b5cf6");
    const target = Math.ceil(grandTotal / 10) * 10;
    const diff = target - grandTotal;
    if (diff > 0) {
      setTax((prev) => Math.round((prev + diff) * 100) / 100);
    }
  }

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

    const effectiveMerchant = merchantName.trim() || `${occasion} Split`;
    if (!payerName.trim()) {
      return setFormError("Enter who paid the bill.");
    }
    if (!isValidUpiId(payerUpiId)) {
      return setFormError("Enter a valid UPI ID (for example: name@okaxis).");
    }
    if (items.length === 0) {
      return setFormError("Scan a receipt, enter a quick total, or add items.");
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
          merchantName: effectiveMerchant,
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

      try {
        const entry: RecentBill = {
          id: data.id,
          merchantName: effectiveMerchant,
          grandTotal,
          friendCount: participants.length,
          createdAt: new Date().toISOString(),
        };
        const updated = [
          entry,
          ...recentBills.filter((b) => b.id !== data.id),
        ].slice(0, 12);
        window.localStorage.setItem(
          HISTORY_STORAGE_KEY,
          JSON.stringify(updated)
        );
      } catch {
        // Ignore storage error
      }

      router.push(`/bill/${data.id}`);
    } catch (err) {
      setFormError(err instanceof Error ? err.message : "Failed to save bill.");
    } finally {
      setSaving(false);
    }
  }

  const activeBrushFriend = participants.find((p) => p.id === activeBrushId);
  const assignedItemsCount = items.length - split.unassignedItemIds.length;

  return (
    <main className="relative min-h-screen px-4 pb-28 pt-6 text-zinc-100">
      <CinematicBackdrop
        theme={theme}
        mode={backdropMode}
        customMediaUrl={customMediaUrl}
        customMediaType={customMediaType}
        overlayDim={overlayDim}
      />
      <ClickSparks />

      {/* Hidden Custom Background Video/Image Picker */}
      <input
        ref={bgFileInputRef}
        type="file"
        accept="video/*,image/*"
        onChange={handleCustomBackdropUpload}
        className="hidden"
      />

      <div className="relative z-10 mx-auto max-w-4xl space-y-8">
        {/* Glass Navigation Bar */}
        <motion.header
          initial={{ opacity: 0, y: -12 }}
          animate={{ opacity: 1, y: 0 }}
          className="sticky top-3 z-30 flex flex-wrap items-center justify-between gap-3 rounded-3xl border border-zinc-800/80 bg-zinc-950/75 px-4 py-3 shadow-2xl backdrop-blur-xl"
        >
          <div className="flex items-center gap-3">
            <motion.div
              whileHover={{ rotate: -6, scale: 1.06 }}
              className="flex h-10 w-10 items-center justify-center rounded-2xl bg-gradient-to-br from-emerald-400 to-teal-600 text-zinc-950 shadow-lg shadow-emerald-500/25"
            >
              <Receipt className="h-5 w-5" />
            </motion.div>
            <div>
              <h1 className="text-base font-extrabold tracking-tight text-white sm:text-lg">
                Snap-to-Split
              </h1>
              <p className="hidden text-[11px] text-zinc-400 sm:block">
                Cinematic AI Bill Splitter
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-1.5 sm:gap-2">
            {/* Backdrop Studio Toggle */}
            <motion.button
              whileTap={{ scale: 0.92 }}
              type="button"
              onClick={() => {
                playPop(true);
                setShowBackdropStudio((s) => !s);
              }}
              className={`inline-flex h-9 cursor-pointer items-center gap-1.5 rounded-xl border px-3 text-xs font-semibold transition ${
                showBackdropStudio
                  ? "border-emerald-500/50 bg-emerald-500/15 text-emerald-300"
                  : "border-zinc-800 bg-zinc-900/80 text-zinc-300 hover:border-zinc-600 hover:text-white"
              }`}
            >
              <Film className="h-3.5 w-3.5" />
              <span className="hidden sm:inline">Backdrop</span>
            </motion.button>

            {/* Vibe Theme Switcher */}
            <motion.button
              whileTap={{ scale: 0.92 }}
              type="button"
              onClick={cycleTheme}
              title="Switch accent vibe"
              className="inline-flex h-9 cursor-pointer items-center gap-1.5 rounded-xl border border-zinc-800 bg-zinc-900/80 px-3 text-xs font-semibold text-zinc-300 transition hover:border-zinc-600 hover:text-white"
            >
              <Palette className="h-3.5 w-3.5" />
              <span className={`h-2 w-2 rounded-full ${THEMES[theme].dot}`} />
            </motion.button>

            {/* Recent Splits History */}
            <motion.button
              whileTap={{ scale: 0.92 }}
              type="button"
              onClick={() => {
                playPop(true);
                setShowHistory(true);
              }}
              title="Recent splits"
              className="relative inline-flex h-9 w-9 cursor-pointer items-center justify-center rounded-xl border border-zinc-800 bg-zinc-900/80 text-zinc-300 transition hover:border-zinc-600 hover:text-white"
              aria-label="Recent splits"
            >
              <History className="h-4 w-4" />
              {recentBills.length > 0 && (
                <span className="absolute -right-1 -top-1 flex h-4 min-w-4 items-center justify-center rounded-full bg-emerald-500 px-1 text-[10px] font-extrabold text-zinc-950">
                  {recentBills.length}
                </span>
              )}
            </motion.button>

            {/* Sound Mute Toggle */}
            <motion.button
              whileTap={{ scale: 0.92 }}
              type="button"
              onClick={toggleMute}
              title={muted ? "Unmute sound effects" : "Mute sound effects"}
              className="inline-flex h-9 w-9 cursor-pointer items-center justify-center rounded-xl border border-zinc-800 bg-zinc-900/80 text-zinc-300 transition hover:border-zinc-600 hover:text-white"
              aria-label={muted ? "Unmute sounds" : "Mute sounds"}
            >
              {muted ? (
                <VolumeX className="h-4 w-4 text-zinc-500" />
              ) : (
                <Volume2 className="h-4 w-4 text-emerald-400" />
              )}
            </motion.button>

            {/* Bill Roulette */}
            <motion.button
              whileHover={{ scale: 1.04 }}
              whileTap={{ scale: 0.94 }}
              type="button"
              onClick={(e) => {
                playPop(true);
                triggerSparks(e.clientX, e.clientY, "#f59e0b");
                setShowRoulette(true);
              }}
              className="inline-flex h-9 cursor-pointer items-center gap-1.5 rounded-xl border border-amber-500/40 bg-amber-500/15 px-3 text-xs font-bold text-amber-300 transition hover:bg-amber-500/25"
            >
              <Dices className="h-4 w-4" />
              <span className="hidden sm:inline">Roulette</span>
            </motion.button>
          </div>
        </motion.header>

        {/* Expandable Backdrop Studio Panel (Live Video / Photo / 3D Canvas Controls) */}
        <AnimatePresence>
          {showBackdropStudio && (
            <motion.div
              initial={{ opacity: 0, y: -10, scale: 0.98 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: -10, scale: 0.98 }}
              className="rounded-3xl border border-emerald-500/30 bg-zinc-950/90 p-4 shadow-2xl backdrop-blur-xl"
            >
              <div className="mb-3 flex items-center justify-between">
                <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-emerald-400">
                  <Sliders className="h-3.5 w-3.5" />
                  Backdrop Studio &mdash; Video, Photo &amp; 3D Motion
                </div>
                <button
                  type="button"
                  onClick={() => setShowBackdropStudio(false)}
                  className="cursor-pointer rounded-lg p-1 text-zinc-400 hover:bg-zinc-800 hover:text-white"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                {(
                  [
                    { id: "cyber", label: "3D Neon Grid" },
                    { id: "particles", label: "Constellations" },
                    { id: "aurora", label: "Aurora Orbs" },
                    { id: "media", label: "Video / Photo" },
                  ] as const
                ).map((opt) => (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => selectBackdropMode(opt.id)}
                    className={`cursor-pointer rounded-xl border px-3 py-1.5 text-xs font-bold transition ${
                      backdropMode === opt.id
                        ? "border-emerald-400 bg-emerald-500/20 text-emerald-300"
                        : "border-zinc-800 bg-zinc-900 text-zinc-400 hover:text-white"
                    }`}
                  >
                    {opt.label}
                  </button>
                ))}

                <button
                  type="button"
                  onClick={() => bgFileInputRef.current?.click()}
                  className="ml-auto inline-flex cursor-pointer items-center gap-1.5 rounded-xl bg-white px-3.5 py-1.5 text-xs font-bold text-zinc-950 transition hover:bg-zinc-200"
                >
                  <Upload className="h-3.5 w-3.5" />
                  Pick BG Video / Photo
                </button>
              </div>

              <div className="mt-3 flex flex-wrap items-center justify-between gap-3 border-t border-zinc-800 pt-3 text-xs text-zinc-400">
                <label className="flex flex-1 items-center gap-3">
                  <ImageIcon className="h-3.5 w-3.5 text-zinc-500" />
                  <span>Darkness Dimmer</span>
                  <input
                    type="range"
                    min={0.3}
                    max={0.85}
                    step={0.05}
                    value={overlayDim}
                    onChange={(e) => setOverlayDim(Number(e.target.value))}
                    className="w-36 accent-emerald-500"
                  />
                  <span className="font-mono text-zinc-300">
                    {Math.round(overlayDim * 100)}%
                  </span>
                </label>
                <span className="text-[11px] text-zinc-500">
                  Tip: Drop any <code className="text-zinc-300">public/bg-video.mp4</code> to make it your default video.
                </span>
              </div>
            </motion.div>
          )}
        </AnimatePresence>

        {/* CRED / Apple / Stripe Style Hero & Bento Showcase */}
        <HeroShowcase
          onStartSplitting={scrollToWorkspace}
          onLoadDemo={handleLoadDemoBill}
          onOpenRoulette={(e) => {
            playPop(true);
            triggerSparks(e.clientX, e.clientY, "#f59e0b");
            setShowRoulette(true);
          }}
        />

        {/* Main Workspace Anchor */}
        <div ref={workspaceRef} className="mx-auto max-w-3xl space-y-6 pt-2">
          {/* Mode Switcher: Itemized AI Scan vs Quick Equal Split */}
          <div className="flex items-center justify-between gap-3 rounded-2xl border border-zinc-800/80 bg-zinc-950/75 p-1.5 backdrop-blur-md">
            <button
              type="button"
              onClick={() => {
                playPop(true);
                setSplitMode("itemized");
              }}
              className={`flex flex-1 cursor-pointer items-center justify-center gap-2 rounded-xl py-2.5 text-xs font-extrabold transition ${
                splitMode === "itemized"
                  ? "bg-gradient-to-r from-emerald-500 to-teal-500 text-zinc-950 shadow-md"
                  : "text-zinc-400 hover:text-white"
              }`}
            >
              <Receipt className="h-4 w-4" />
              AI Itemized Receipt
            </button>
            <button
              type="button"
              onClick={() => {
                playPop(true);
                setSplitMode("quick");
                if (quickAmount > 0) {
                  syncQuickModeItem(quickAmount, participants, occasion);
                }
              }}
              className={`flex flex-1 cursor-pointer items-center justify-center gap-2 rounded-xl py-2.5 text-xs font-extrabold transition ${
                splitMode === "quick"
                  ? "bg-gradient-to-r from-emerald-500 to-teal-500 text-zinc-950 shadow-md"
                  : "text-zinc-400 hover:text-white"
              }`}
            >
              <Calculator className="h-4 w-4" />
              Quick Equal Split
            </button>
          </div>

          {/* Receipt Uploader (Itemized Mode) OR Instant Total Box (Quick Mode) */}
          <AnimatePresence mode="wait">
            {splitMode === "itemized" ? (
              <motion.div
                key="uploader"
                initial={{ opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -8 }}
              >
                <ReceiptUploader onParsed={handleParsedReceipt} />
              </motion.div>
            ) : (
              <motion.div
                key="quick-calc"
                initial={{ opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -8 }}
              >
                <SpotlightCard>
                  <div className="flex flex-col items-center py-3 text-center">
                    <span className="mb-2 inline-flex items-center gap-1.5 rounded-full bg-emerald-500/15 px-3 py-1 text-[11px] font-bold text-emerald-300">
                      <Calculator className="h-3.5 w-3.5" />
                      No Receipt Needed &mdash; Instant Equal Split
                    </span>
                    <label className="mt-2 text-xs text-zinc-400">
                      Enter total bill amount (₹)
                    </label>
                    <input
                      type="number"
                      min={0}
                      step="1"
                      placeholder="1200"
                      value={quickAmount || ""}
                      onChange={(e) => {
                        const val = Math.max(0, Number(e.target.value) || 0);
                        setQuickAmount(val);
                        syncQuickModeItem(val, participants, occasion);
                      }}
                      className="mt-2 w-56 rounded-2xl border border-zinc-700 bg-zinc-950/80 px-4 py-3 text-center text-3xl font-black text-emerald-400 focus:border-emerald-500 focus:outline-none"
                    />
                    <p className="mt-2 text-xs text-zinc-400">
                      Split evenly across{" "}
                      <strong className="text-white">
                        {participants.length}
                      </strong>{" "}
                      {participants.length === 1 ? "person" : "friends"} (
                      <strong className="text-emerald-300">
                        {formatINR(
                          participants.length > 0
                            ? grandTotal / participants.length
                            : 0
                        )}
                      </strong>{" "}
                      each)
                    </p>
                  </div>
                </SpotlightCard>
              </motion.div>
            )}
          </AnimatePresence>

          {/* Step 1: Occasion & Bill Details */}
          <SpotlightCard>
            <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
              <h2 className="text-xs font-bold uppercase tracking-widest text-emerald-400">
                1. Bill &amp; UPI Details
              </h2>
              {payerUpiId && isValidUpiId(payerUpiId) && (
                <span className="rounded-full bg-emerald-500/15 px-2.5 py-0.5 text-[10px] font-bold text-emerald-300">
                  UPI auto-saved
                </span>
              )}
            </div>

            {/* Occasion Tag Selector */}
            <div className="mb-3.5 flex flex-wrap gap-1.5">
              {OCCASIONS.map((occ) => {
                const Icon = occ.icon;
                const active = occasion === occ.id;
                return (
                  <button
                    key={occ.id}
                    type="button"
                    onClick={() => {
                      playPop(true);
                      setOccasion(occ.id);
                      if (splitMode === "quick" && quickAmount > 0) {
                        syncQuickModeItem(quickAmount, participants, occ.id);
                      }
                    }}
                    className={`inline-flex cursor-pointer items-center gap-1.5 rounded-full border px-3 py-1 text-xs font-semibold transition ${
                      active
                        ? "border-emerald-400/60 bg-emerald-500/20 text-emerald-300"
                        : "border-zinc-800 bg-zinc-950/60 text-zinc-400 hover:border-zinc-600 hover:text-zinc-200"
                    }`}
                  >
                    <Icon className="h-3.5 w-3.5" />
                    {occ.id}
                  </button>
                );
              })}
            </div>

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

          {/* Step 2: Squad + Saved Presets */}
          <SpotlightCard>
            <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
              <h2 className="flex items-center gap-2 text-xs font-bold uppercase tracking-widest text-emerald-400">
                <Users className="h-4 w-4" />
                2. Your Squad ({participants.length})
              </h2>

              {participants.length >= 2 && !savingSquadMode && (
                <button
                  type="button"
                  onClick={() => {
                    playPop(true);
                    setSavingSquadMode(true);
                  }}
                  className="inline-flex cursor-pointer items-center gap-1 text-[11px] font-bold text-emerald-400 hover:underline"
                >
                  <BookmarkPlus className="h-3.5 w-3.5" />
                  Save Squad Preset
                </button>
              )}
            </div>

            <AnimatePresence>
              {savingSquadMode && (
                <motion.div
                  initial={{ opacity: 0, height: 0 }}
                  animate={{ opacity: 1, height: "auto" }}
                  exit={{ opacity: 0, height: 0 }}
                  className="mb-3 overflow-hidden"
                >
                  <div className="flex gap-2 rounded-2xl border border-emerald-500/30 bg-emerald-500/10 p-2">
                    <input
                      type="text"
                      placeholder="Preset name (e.g., College Squad)"
                      value={squadLabel}
                      onChange={(e) => setSquadLabel(e.target.value)}
                      onKeyDown={(e) => e.key === "Enter" && saveCurrentSquad()}
                      className="flex-1 rounded-xl border border-zinc-700 bg-zinc-950 px-3 py-1.5 text-xs text-white focus:border-emerald-500 focus:outline-none"
                    />
                    <button
                      type="button"
                      onClick={saveCurrentSquad}
                      className="cursor-pointer rounded-xl bg-emerald-500 px-3 py-1.5 text-xs font-bold text-zinc-950 hover:bg-emerald-400"
                    >
                      Save
                    </button>
                    <button
                      type="button"
                      onClick={() => setSavingSquadMode(false)}
                      className="cursor-pointer rounded-xl px-2 text-xs text-zinc-400 hover:text-white"
                    >
                      Cancel
                    </button>
                  </div>
                </motion.div>
              )}
            </AnimatePresence>

            {savedSquads.length > 0 && (
              <div className="mb-3 flex flex-wrap items-center gap-1.5">
                <span className="inline-flex items-center gap-1 text-[11px] font-medium text-zinc-500">
                  <Bookmark className="h-3 w-3" />
                  Presets:
                </span>
                {savedSquads.map((sq) => (
                  <div
                    key={sq.id}
                    className="inline-flex items-center overflow-hidden rounded-full border border-zinc-700/80 bg-zinc-950/70 text-[11px]"
                  >
                    <button
                      type="button"
                      onClick={(e) => loadSquadPreset(sq, e)}
                      className="cursor-pointer px-2.5 py-1 font-semibold text-zinc-200 hover:bg-emerald-500/20 hover:text-emerald-300"
                    >
                      {sq.label} ({sq.names.length})
                    </button>
                    <button
                      type="button"
                      onClick={() => deleteSquadPreset(sq.id)}
                      className="cursor-pointer border-l border-zinc-800 px-2 py-1 text-zinc-500 hover:text-rose-400"
                      aria-label={`Delete ${sq.label}`}
                    >
                      &times;
                    </button>
                  </div>
                ))}
              </div>
            )}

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
                      transition={{
                        type: "spring",
                        stiffness: 420,
                        damping: 24,
                      }}
                    >
                      <div
                        draggable={splitMode === "itemized"}
                        onDragStart={(e) => {
                          e.dataTransfer.setData("text/plain", p.id);
                          e.dataTransfer.effectAllowed = "copy";
                          setDraggedFriendId(p.id);
                        }}
                        onDragEnd={() => {
                          setDraggedFriendId(null);
                          setDropTargetItemId(null);
                        }}
                        onClick={(e) => {
                          if (splitMode !== "itemized") return;
                          playPop(!isBrushing);
                          if (!isBrushing) {
                            triggerSparks(e.clientX, e.clientY, palette.bar);
                          }
                          setActiveBrushId(isBrushing ? null : p.id);
                        }}
                        className={`inline-flex select-none items-center gap-1.5 rounded-full border px-3 py-1.5 text-xs font-semibold transition ${
                          splitMode === "itemized"
                            ? "cursor-grab active:cursor-grabbing"
                            : ""
                        } ${
                          isBrushing
                            ? `${palette.soft} scale-105 ring-2 ${palette.ring}`
                            : "border-zinc-700/80 bg-zinc-950/70 text-zinc-200 hover:border-zinc-500"
                        }`}
                      >
                        {splitMode === "itemized" && (
                          <GripVertical className="h-3 w-3 text-zinc-500" />
                        )}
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

          {/* Step 3: Itemized Dishes & Paint-to-Split (Hidden in Quick Equal Mode) */}
          {splitMode === "itemized" && (
            <SpotlightCard>
              <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
                <div>
                  <h2 className="text-xs font-bold uppercase tracking-widest text-emerald-400">
                    3. Items &amp; Paint-to-Split
                  </h2>
                  <p className="mt-0.5 text-[11px] text-zinc-500">
                    Drag friends onto dishes, tap to paint, or tap{" "}
                    <strong className="text-zinc-300">1&times;</strong> for{" "}
                    <strong className="text-zinc-300">2&times; / 3&times;</strong>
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
                        <strong>Brush Active:</strong> Tap any dish card below
                        to stamp/unstamp{" "}
                        <strong>{activeBrushFriend.name}</strong>.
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
                  OCR totals didn&apos;t match the printed grand total—check the
                  prices below.
                </div>
              )}

              {items.length === 0 ? (
                <p className="py-8 text-center text-sm text-zinc-500">
                  Scan a receipt above, click{" "}
                  <strong className="text-zinc-300">Try 1-Click Demo</strong>, or
                  click <strong className="text-zinc-300">Add Item</strong>.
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
                              handleDropFriendOnItem(item.id, friendId, e);
                            }
                          }}
                          onClick={(e) => {
                            if (activeBrushId) {
                              toggleAssignment(item.id, activeBrushId, e);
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
                            activeBrushId
                              ? "cursor-pointer hover:scale-[1.01]"
                              : ""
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
                                      toggleAssignment(item.id, p.id, e);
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
                                        cyclePortionWeight(item.id, p.id, e);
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
                                splitItemEqually(item.id, e);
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

              {/* Tax, Discount & Quick Presets */}
              <div className="mt-5 border-t border-zinc-800 pt-4">
                <div className="mb-3 flex flex-wrap items-center gap-1.5">
                  <span className="inline-flex items-center gap-1 text-[11px] font-medium text-zinc-500">
                    <Percent className="h-3 w-3" />
                    Quick:
                  </span>
                  <button
                    type="button"
                    onClick={(e) => applyQuickTaxPercent(5, e)}
                    disabled={subtotal <= 0}
                    className="cursor-pointer rounded-full border border-zinc-700/80 bg-zinc-950/70 px-2.5 py-1 text-[11px] font-semibold text-zinc-300 transition hover:border-emerald-500/50 hover:text-emerald-300 disabled:opacity-40"
                  >
                    5% GST
                  </button>
                  <button
                    type="button"
                    onClick={(e) => applyQuickTaxPercent(18, e)}
                    disabled={subtotal <= 0}
                    className="cursor-pointer rounded-full border border-zinc-700/80 bg-zinc-950/70 px-2.5 py-1 text-[11px] font-semibold text-zinc-300 transition hover:border-emerald-500/50 hover:text-emerald-300 disabled:opacity-40"
                  >
                    18% GST
                  </button>
                  <button
                    type="button"
                    onClick={(e) => addTipPercent(5, e)}
                    disabled={subtotal <= 0}
                    className="cursor-pointer rounded-full border border-amber-500/30 bg-amber-500/10 px-2.5 py-1 text-[11px] font-semibold text-amber-300 transition hover:bg-amber-500/20 disabled:opacity-40"
                  >
                    +5% Tip
                  </button>
                  <button
                    type="button"
                    onClick={(e) => addTipPercent(10, e)}
                    disabled={subtotal <= 0}
                    className="cursor-pointer rounded-full border border-amber-500/30 bg-amber-500/10 px-2.5 py-1 text-[11px] font-semibold text-amber-300 transition hover:bg-amber-500/20 disabled:opacity-40"
                  >
                    +10% Tip
                  </button>
                  <button
                    type="button"
                    onClick={roundUpGrandTotal}
                    disabled={grandTotal <= 0}
                    className="cursor-pointer rounded-full border border-violet-500/30 bg-violet-500/10 px-2.5 py-1 text-[11px] font-semibold text-violet-300 transition hover:bg-violet-500/20 disabled:opacity-40"
                  >
                    Round Up ₹10
                  </button>
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <label className="text-xs font-medium text-zinc-400">
                    Tax / GST / Tip (₹)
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
              </div>
            </SpotlightCard>
          )}

          {/* Step 4: Live Breakdown */}
          <SpotlightCard>
            <div className="mb-3 flex items-center justify-between">
              <h2 className="text-xs font-bold uppercase tracking-widest text-emerald-400">
                {splitMode === "itemized" ? "4. Live Breakdown" : "3. Live Breakdown"}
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
                      transition={{
                        type: "spring",
                        stiffness: 260,
                        damping: 28,
                      }}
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
              className="btn-sheen mt-5 flex w-full cursor-pointer items-center justify-center gap-2 rounded-2xl bg-gradient-to-r from-emerald-500 to-teal-500 py-3.5 text-sm font-extrabold text-zinc-950 shadow-lg shadow-emerald-500/20 transition hover:brightness-110 disabled:opacity-60"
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
      </div>

      {/* Apple / CRED Style Floating Bottom Summary Dock */}
      <AnimatePresence>
        {grandTotal > 0 && (
          <motion.div
            initial={{ y: 90, opacity: 0 }}
            animate={{ y: 0, opacity: 1 }}
            exit={{ y: 90, opacity: 0 }}
            transition={{ type: "spring", stiffness: 320, damping: 28 }}
            className="fixed bottom-4 left-1/2 z-40 w-[calc(100%-2rem)] max-w-2xl -translate-x-1/2 rounded-2xl border border-zinc-700/80 bg-zinc-950/85 px-4 py-3 shadow-[0_18px_50px_rgba(0,0,0,0.75)] backdrop-blur-xl"
          >
            <div className="flex items-center justify-between gap-3">
              <div className="flex items-center gap-3">
                <div>
                  <p className="text-[10px] font-bold uppercase tracking-wider text-zinc-400">
                    {occasion} &middot; {participants.length} Friends
                  </p>
                  <AnimatedRupee
                    value={grandTotal}
                    className="text-lg font-black text-emerald-400 tabular-nums"
                  />
                </div>
                {splitMode === "itemized" && items.length > 0 && (
                  <span
                    className={`hidden rounded-full px-2.5 py-1 text-[11px] font-bold sm:inline-flex ${
                      split.unassignedItemIds.length === 0
                        ? "bg-emerald-500/15 text-emerald-300"
                        : "bg-amber-500/15 text-amber-300"
                    }`}
                  >
                    {assignedItemsCount}/{items.length} assigned
                  </span>
                )}
              </div>

              <motion.button
                whileTap={{ scale: 0.95 }}
                type="button"
                onClick={handleSaveBill}
                disabled={saving}
                className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl bg-gradient-to-r from-emerald-500 to-teal-500 px-4 py-2.5 text-xs font-extrabold text-zinc-950 shadow-md transition hover:brightness-110 disabled:opacity-60"
              >
                {saving ? (
                  <Loader2 className="h-3.5 w-3.5 animate-spin" />
                ) : (
                  <>
                    Create UPI Split
                    <ArrowRight className="h-3.5 w-3.5" />
                  </>
                )}
              </motion.button>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Bill Roulette Modal */}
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

      {/* Slide-Out Recent Splits Drawer */}
      <AnimatePresence>
        {showHistory && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 flex justify-end bg-black/70 backdrop-blur-sm"
            onClick={() => setShowHistory(false)}
          >
            <motion.aside
              initial={{ x: "100%" }}
              animate={{ x: 0 }}
              exit={{ x: "100%" }}
              transition={{ type: "spring", stiffness: 320, damping: 32 }}
              onClick={(e) => e.stopPropagation()}
              className="flex h-full w-full max-w-sm flex-col border-l border-zinc-800 bg-zinc-950 p-5 shadow-2xl"
            >
              <div className="mb-4 flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <History className="h-5 w-5 text-emerald-400" />
                  <h3 className="text-base font-bold text-white">
                    Recent Splits
                  </h3>
                </div>
                <button
                  type="button"
                  onClick={() => setShowHistory(false)}
                  className="cursor-pointer rounded-lg p-1.5 text-zinc-400 hover:bg-zinc-800 hover:text-white"
                  aria-label="Close history"
                >
                  <X className="h-5 w-5" />
                </button>
              </div>

              {recentBills.length === 0 ? (
                <div className="my-auto text-center text-sm text-zinc-500">
                  Bills you create on this device will appear here for quick
                  re-opening.
                </div>
              ) : (
                <div className="flex-1 space-y-2.5 overflow-y-auto pr-1">
                  {recentBills.map((b) => (
                    <div
                      key={b.id}
                      className="flex items-center justify-between gap-2 rounded-2xl border border-zinc-800 bg-zinc-900/70 p-3.5 transition hover:border-emerald-500/40"
                    >
                      <Link
                        href={`/bill/${b.id}`}
                        className="min-w-0 flex-1"
                        onClick={() => setShowHistory(false)}
                      >
                        <p className="truncate text-sm font-bold text-white">
                          {b.merchantName}
                        </p>
                        <p className="text-xs text-zinc-400">
                          {formatINR(b.grandTotal)} &middot; {b.friendCount}{" "}
                          friends
                        </p>
                      </Link>
                      <button
                        type="button"
                        onClick={() => deleteRecentBill(b.id)}
                        className="cursor-pointer p-1.5 text-zinc-500 hover:text-rose-400"
                        aria-label="Remove from history"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </motion.aside>
          </motion.div>
        )}
      </AnimatePresence>
    </main>
  );
}