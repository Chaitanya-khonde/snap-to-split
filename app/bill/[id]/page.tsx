"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import { AnimatePresence, motion } from "motion/react";
import { QRCodeSVG } from "qrcode.react";
import {
  ArrowLeft,
  Check,
  CheckCircle2,
  Circle,
  Copy,
  Crown,
  ExternalLink,
  Loader2,
  MessageCircle,
  PartyPopper,
  QrCode,
  Receipt,
  Share2,
  Sparkles,
  Trophy,
  Volume2,
  VolumeX,
  X,
} from "lucide-react";
import AmbientBackground, {
  getSavedTheme,
  type ThemeKey,
} from "@/components/AmbientBackground";
import AnimatedRupee from "@/components/AnimatedRupee";
import ClickSparks, { triggerSparks } from "@/components/ClickSparks";
import ShareCardButton from "@/components/ShareCardButton";
import SpotlightCard from "@/components/SpotlightCard";
import {
  isSoundMuted,
  playFanfare,
  playPaidChime,
  playPop,
  setSoundMuted,
} from "@/lib/fx";
import { buildUpiLink, formatINR } from "@/lib/upi";

interface AssignmentRecord {
  id: string;
  billItemId: string;
  participantId: string;
  shareWeight: number;
}

interface BillItemRecord {
  id: string;
  name: string;
  quantity: number;
  totalPrice: number;
  assignments: AssignmentRecord[];
}

interface ParticipantRecord {
  id: string;
  name: string;
  amountOwed: number;
  isPaid: boolean;
  paidAt: string | null;
}

interface BillRecord {
  id: string;
  merchantName: string;
  payerName: string;
  payerUpiId: string;
  subtotal: number;
  tax: number;
  discount: number;
  grandTotal: number;
  createdAt: string;
  items: BillItemRecord[];
  participants: ParticipantRecord[];
}

const AVATAR_COLORS = [
  "bg-emerald-500",
  "bg-violet-500",
  "bg-amber-500",
  "bg-rose-500",
  "bg-sky-500",
  "bg-pink-500",
  "bg-cyan-500",
  "bg-lime-500",
];

function ConfettiCanvas({ burstKey }: { burstKey: number }) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    if (burstKey === 0) return;
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    canvas.width = window.innerWidth;
    canvas.height = window.innerHeight;

    const colors = [
      "#10b981",
      "#8b5cf6",
      "#f59e0b",
      "#f43f5e",
      "#0ea5e9",
      "#facc15",
    ];

    const particles = Array.from({ length: 140 }, () => ({
      x: canvas.width * (0.15 + Math.random() * 0.7),
      y: -20 - Math.random() * 140,
      w: 6 + Math.random() * 6,
      h: 4 + Math.random() * 5,
      vx: (Math.random() - 0.5) * 7.5,
      vy: 2.5 + Math.random() * 5.5,
      rot: Math.random() * Math.PI * 2,
      vRot: (Math.random() - 0.5) * 0.25,
      color: colors[Math.floor(Math.random() * colors.length)],
      opacity: 1,
    }));

    let frameId = 0;
    const startTime = performance.now();

    const animate = (now: number) => {
      const elapsed = now - startTime;
      ctx.clearRect(0, 0, canvas.width, canvas.height);

      let alive = false;
      for (const p of particles) {
        p.x += p.vx;
        p.y += p.vy;
        p.vy += 0.09;
        p.vx *= 0.99;
        p.rot += p.vRot;
        if (elapsed > 2200) {
          p.opacity = Math.max(0, p.opacity - 0.025);
        }

        if (p.y < canvas.height + 40 && p.opacity > 0) {
          alive = true;
          ctx.save();
          ctx.globalAlpha = p.opacity;
          ctx.translate(p.x, p.y);
          ctx.rotate(p.rot);
          ctx.fillStyle = p.color;
          ctx.fillRect(-p.w / 2, -p.h / 2, p.w, p.h);
          ctx.restore();
        }
      }

      if (alive && elapsed < 4200) {
        frameId = requestAnimationFrame(animate);
      } else {
        ctx.clearRect(0, 0, canvas.width, canvas.height);
      }
    };

    frameId = requestAnimationFrame(animate);
    return () => cancelAnimationFrame(frameId);
  }, [burstKey]);

  return (
    <canvas
      ref={canvasRef}
      className="pointer-events-none fixed inset-0 z-50 h-full w-full"
    />
  );
}

export default function BillPage() {
  const params = useParams<{ id: string }>();
  const billId = Array.isArray(params?.id) ? params.id[0] : params?.id;

  const [theme, setTheme] = useState<ThemeKey>("emerald");
  const [bill, setBill] = useState<BillRecord | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [togglingId, setTogglingId] = useState<string | null>(null);
  const [qrParticipant, setQrParticipant] = useState<ParticipantRecord | null>(
    null
  );
  const [qrTilt, setQrTilt] = useState({ rx: 0, ry: 0 });
  const [copiedKey, setCopiedKey] = useState<string | null>(null);
  const [confettiKey, setConfettiKey] = useState(0);
  const [muted, setMutedState] = useState(false);

 useEffect(() => {
  const frameId = window.requestAnimationFrame(() => {
    setTheme(getSavedTheme());
    setMutedState(isSoundMuted());
  });
  return () => window.cancelAnimationFrame(frameId);
}, []);
  function toggleMute() {
    const next = !muted;
    setMutedState(next);
    setSoundMuted(next);
    if (!next) playPop(true);
  }

  useEffect(() => {
    if (!billId) return;

    async function loadBill() {
      try {
        setLoading(true);
        const res = await fetch(`/api/bills/${billId}`);
        const data = await res.json();
        if (!res.ok) {
          throw new Error(data.error || "Could not load bill.");
        }
        setBill(data as BillRecord);
      } catch (err) {
        setError(err instanceof Error ? err.message : "Failed to load bill.");
      } finally {
        setLoading(false);
      }
    }

    loadBill();
  }, [billId]);

  const squadTitles = useMemo(() => {
    const map = new Map<string, string>();
    if (!bill) return map;

    const nonZero = bill.participants.filter((p) => p.amountOwed > 0);
    if (nonZero.length < 2) return map;

    const sorted = [...nonZero].sort((a, b) => b.amountOwed - a.amountOwed);
    if (sorted[0].amountOwed > sorted[sorted.length - 1].amountOwed) {
      map.set(sorted[0].id, "Big Spender");
      map.set(sorted[sorted.length - 1].id, "Smart Saver");
    }

    let topSharedId: string | null = null;
    let topSharedCount = 0;
    for (const p of bill.participants) {
      const count = bill.items.filter(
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
  }, [bill]);

  async function togglePaid(
    participant: ParticipantRecord,
    e: React.MouseEvent
  ) {
    if (!bill) return;
    const wasAllPaid = bill.participants.every((p) => p.isPaid);
    const markingPaid = !participant.isPaid;

    try {
      setTogglingId(participant.id);
      const res = await fetch(
        `/api/bills/${bill.id}/participants/${participant.id}`,
        {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ isPaid: markingPaid }),
        }
      );

      const updated = await res.json();
      if (!res.ok) {
        throw new Error(updated.error || "Could not update payment status.");
      }

      const nextParticipants = bill.participants.map((p) =>
        p.id === participant.id ? { ...p, ...updated } : p
      );

      setBill({ ...bill, participants: nextParticipants });

      const isNowAllPaid =
        nextParticipants.length > 0 && nextParticipants.every((p) => p.isPaid);

      if (!wasAllPaid && isNowAllPaid) {
        playFanfare();
        triggerSparks(e.clientX, e.clientY, "#10b981");
        setConfettiKey((k) => k + 1);
      } else if (markingPaid) {
        playPaidChime();
        triggerSparks(e.clientX, e.clientY, "#10b981");
      } else {
        playPop(false);
      }
    } catch (err) {
      alert(err instanceof Error ? err.message : "Failed to update status.");
    } finally {
      setTogglingId(null);
    }
  }

  async function copyText(text: string, key: string, e?: React.MouseEvent) {
    try {
      await navigator.clipboard.writeText(text);
      playPop(true);
      if (e) triggerSparks(e.clientX, e.clientY, "#10b981");
      setCopiedKey(key);
      setTimeout(() => setCopiedKey(null), 2000);
    } catch {
      alert("Copy failed. Please copy manually.");
    }
  }

  function handleWhatsAppShare() {
    if (!bill) return;
    playPop(true);
    const shareUrl = window.location.href;
    const lines = [
      `*${bill.merchantName} — Squad Bill Split*`,
      `Total: ${formatINR(bill.grandTotal)} (Paid by ${bill.payerName})`,
      "",
      ...bill.participants.map((p) => {
        const title = squadTitles.get(p.id);
        const tag = title ? ` [${title}]` : "";
        return `${p.isPaid ? "✅" : "⏳"} ${p.name}${tag}: ${formatINR(p.amountOwed)}`;
      }),
      "",
      `UPI ID: ${bill.payerUpiId}`,
      `Tap to pay or view QR: ${shareUrl}`,
    ];

    const url = `https://wa.me/?text=${encodeURIComponent(lines.join("\n"))}`;
    window.open(url, "_blank", "noopener,noreferrer");
  }

  function handleNudgeFriend(p: ParticipantRecord) {
    if (!bill) return;
    playPop(true);
    const shareUrl = window.location.href;
    const msg = [
      `Hey ${p.name}! Friendly nudge for our *${bill.merchantName}* bill.`,
      `Your share is *${formatINR(p.amountOwed)}* to ${bill.payerName} (${bill.payerUpiId}).`,
      `Tap here for 1-click UPI / QR: ${shareUrl}`,
    ].join("\n");

    const url = `https://wa.me/?text=${encodeURIComponent(msg)}`;
    window.open(url, "_blank", "noopener,noreferrer");
  }

  if (loading) {
    return (
      <main className="relative flex min-h-screen items-center justify-center text-zinc-100">
        <AmbientBackground theme={theme} />
        <div className="relative z-10 flex items-center gap-2.5 text-sm text-zinc-400">
          <Loader2 className="h-5 w-5 animate-spin text-emerald-400" />
          Loading squad split...
        </div>
      </main>
    );
  }

  if (error || !bill) {
    return (
      <main className="relative flex min-h-screen flex-col items-center justify-center gap-4 px-4 text-center text-zinc-100">
        <AmbientBackground theme={theme} />
        <p className="relative z-10 text-sm font-medium text-rose-400">
          {error || "Bill not found."}
        </p>
        <Link
          href="/"
          className="relative z-10 inline-flex items-center gap-1.5 rounded-2xl bg-emerald-500 px-5 py-2.5 text-sm font-bold text-zinc-950 hover:bg-emerald-400"
        >
          <ArrowLeft className="h-4 w-4" />
          Back to Snap-to-Split
        </Link>
      </main>
    );
  }

  const paidCount = bill.participants.filter((p) => p.isPaid).length;
  const totalCount = bill.participants.length;
  const allSettled = totalCount > 0 && paidCount === totalCount;

  const collectedAmount = bill.participants
    .filter((p) => p.isPaid)
    .reduce((sum, p) => sum + p.amountOwed, 0);
  const totalOwed = bill.participants.reduce((sum, p) => sum + p.amountOwed, 0);
  const settledPct =
    totalOwed > 0
      ? Math.min(100, Math.round((collectedAmount / totalOwed) * 100))
      : allSettled
      ? 100
      : 0;

  return (
    <main className="relative min-h-screen px-4 py-8 pb-14 text-zinc-100">
      <AmbientBackground theme={theme} />
      <ClickSparks />
      <ConfettiCanvas burstKey={confettiKey} />

      <div className="relative z-10 mx-auto max-w-2xl space-y-6">
        {/* Top Bar */}
        <div className="flex flex-wrap items-center justify-between gap-2">
          <Link
            href="/"
            className="inline-flex items-center gap-1.5 rounded-xl border border-zinc-800 bg-zinc-900/70 px-3.5 py-2 text-xs font-semibold text-zinc-300 transition hover:border-zinc-600 hover:text-white"
          >
            <ArrowLeft className="h-4 w-4" />
            New Split
          </Link>

          <div className="flex flex-wrap items-center gap-2">
            <motion.button
              whileTap={{ scale: 0.9 }}
              type="button"
              onClick={toggleMute}
              className="inline-flex h-8 w-8 cursor-pointer items-center justify-center rounded-xl border border-zinc-800 bg-zinc-900/80 text-zinc-300 hover:border-zinc-600"
              aria-label={muted ? "Unmute sounds" : "Mute sounds"}
            >
              {muted ? (
                <VolumeX className="h-3.5 w-3.5 text-zinc-500" />
              ) : (
                <Volume2 className="h-3.5 w-3.5 text-emerald-400" />
              )}
            </motion.button>

            <ShareCardButton
              merchantName={bill.merchantName}
              payerName={bill.payerName}
              payerUpiId={bill.payerUpiId}
              grandTotal={bill.grandTotal}
              participants={bill.participants}
              squadTitles={squadTitles}
            />

            <motion.button
              whileTap={{ scale: 0.94 }}
              type="button"
              onClick={(e) => copyText(window.location.href, "link", e)}
              className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl border border-zinc-700/80 bg-zinc-900/80 px-3.5 py-2 text-xs font-semibold text-zinc-200 transition hover:border-zinc-500"
            >
              {copiedKey === "link" ? (
                <>
                  <Check className="h-3.5 w-3.5 text-emerald-400" />
                  Copied
                </>
              ) : (
                <>
                  <Copy className="h-3.5 w-3.5" />
                  Copy Link
                </>
              )}
            </motion.button>

            <motion.button
              whileHover={{ scale: 1.03 }}
              whileTap={{ scale: 0.94 }}
              type="button"
              onClick={handleWhatsAppShare}
              className="btn-sheen inline-flex cursor-pointer items-center gap-1.5 rounded-xl bg-gradient-to-r from-emerald-500 to-teal-500 px-3.5 py-2 text-xs font-bold text-zinc-950 shadow-lg shadow-emerald-500/20 transition hover:brightness-110"
            >
              <Share2 className="h-3.5 w-3.5" />
              Share Split
            </motion.button>
          </div>
        </div>

        {/* 100% Settled Celebration Banner */}
        <AnimatePresence>
          {allSettled && (
            <motion.div
              initial={{ opacity: 0, scale: 0.9, y: -12 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.9 }}
              transition={{ type: "spring", stiffness: 360, damping: 22 }}
              className="flex flex-wrap items-center justify-between gap-3 rounded-3xl border border-emerald-400/50 bg-gradient-to-r from-emerald-500/20 via-teal-500/15 to-cyan-500/20 p-4 shadow-lg shadow-emerald-500/10"
            >
              <div className="flex items-center gap-3">
                <div className="flex h-10 w-10 items-center justify-center rounded-2xl bg-emerald-500 text-zinc-950">
                  <PartyPopper className="h-5 w-5" />
                </div>
                <div>
                  <p className="text-sm font-extrabold text-emerald-300">
                    100% Settled — Zero Awkward Debts!
                  </p>
                  <p className="text-xs text-zinc-300">
                    Everyone paid their share for {bill.merchantName}.
                  </p>
                </div>
              </div>
              <motion.button
                whileTap={{ scale: 0.92 }}
                type="button"
                onClick={() => {
                  playFanfare();
                  setConfettiKey((k) => k + 1);
                }}
                className="cursor-pointer rounded-xl border border-emerald-400/40 bg-emerald-500/20 px-3 py-1.5 text-xs font-bold text-emerald-200 hover:bg-emerald-500/30"
              >
                Pop Confetti
              </motion.button>
            </motion.div>
          )}
        </AnimatePresence>

        {/* Bill Header & Settlement Progress Card */}
        <SpotlightCard>
          <div className="flex items-start justify-between gap-4">
            <div className="flex items-center gap-3.5">
              <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-gradient-to-br from-emerald-400 to-teal-600 text-zinc-950 shadow-lg shadow-emerald-500/20">
                <Receipt className="h-6 w-6" />
              </div>
              <div>
                <h1 className="text-xl font-extrabold text-white">
                  {bill.merchantName}
                </h1>
                <p className="text-xs text-zinc-400">
                  Paid by{" "}
                  <strong className="text-zinc-200">{bill.payerName}</strong>{" "}
                  &middot; {paidCount} of {totalCount} settled
                </p>
              </div>
            </div>
            <div className="text-right">
              <p className="text-[11px] uppercase tracking-wider text-zinc-400">
                Grand Total
              </p>
              <AnimatedRupee
                value={bill.grandTotal}
                className="text-2xl font-extrabold text-emerald-400 tabular-nums"
              />
            </div>
          </div>

          <div className="mt-5">
            <div className="mb-1.5 flex items-center justify-between text-xs">
              <span className="font-semibold text-zinc-300">
                Collected:{" "}
                <AnimatedRupee
                  value={collectedAmount}
                  className="tabular-nums"
                />
              </span>
              <span className="font-bold text-emerald-400">{settledPct}%</span>
            </div>
            <div className="h-2.5 w-full overflow-hidden rounded-full bg-zinc-800">
              <motion.div
                initial={{ width: 0 }}
                animate={{ width: `${settledPct}%` }}
                transition={{ type: "spring", stiffness: 200, damping: 24 }}
                className="h-full rounded-full bg-gradient-to-r from-emerald-400 to-teal-400"
              />
            </div>
          </div>

          <div className="mt-4 flex items-center justify-between rounded-2xl border border-zinc-800 bg-zinc-950/70 px-4 py-2.5 text-xs">
            <span className="text-zinc-400">
              UPI ID:{" "}
              <strong className="font-mono text-zinc-100">
                {bill.payerUpiId}
              </strong>
            </span>
            <button
              type="button"
              onClick={(e) => copyText(bill.payerUpiId, "upi", e)}
              className="inline-flex cursor-pointer items-center gap-1 font-bold text-emerald-400 hover:underline"
            >
              {copiedKey === "upi" ? (
                <>
                  <Check className="h-3.5 w-3.5" />
                  Copied
                </>
              ) : (
                <>
                  <Copy className="h-3.5 w-3.5" />
                  Copy UPI
                </>
              )}
            </button>
          </div>
        </SpotlightCard>

        {/* Per-Person Settlement Cards with Animated Ink Stamp */}
        <section className="space-y-3">
          <h2 className="text-xs font-bold uppercase tracking-widest text-emerald-400">
            Who Owes What
          </h2>

          {bill.participants.map((p, idx) => {
            const avatarColor = AVATAR_COLORS[idx % AVATAR_COLORS.length];
            const title = squadTitles.get(p.id);
            const upiLink = buildUpiLink({
              upiId: bill.payerUpiId,
              payeeName: bill.payerName,
              amount: p.amountOwed,
              note: `${bill.merchantName} Split`,
            });

            const personItems = bill.items
              .map((item) => {
                const match = item.assignments.find(
                  (a) => a.participantId === p.id
                );
                if (!match) return null;
                return match.shareWeight > 1
                  ? `${item.name} (${match.shareWeight}×)`
                  : item.name;
              })
              .filter(Boolean) as string[];

            return (
              <motion.div
                key={p.id}
                layout
                initial={{ opacity: 0, y: 14 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{
                  type: "spring",
                  stiffness: 320,
                  damping: 26,
                  delay: idx * 0.06,
                }}
                className={`relative overflow-hidden rounded-3xl border p-4 shadow-lg backdrop-blur-md transition-colors ${
                  p.isPaid
                    ? "border-emerald-500/40 bg-emerald-500/10"
                    : "border-zinc-800/80 bg-zinc-900/70"
                }`}
              >
                <AnimatePresence>
                  {p.isPaid && (
                    <motion.div
                      initial={{ scale: 2.5, opacity: 0, rotate: -24 }}
                      animate={{ scale: 1, opacity: 0.22, rotate: -11 }}
                      exit={{ scale: 1.5, opacity: 0 }}
                      transition={{
                        type: "spring",
                        stiffness: 480,
                        damping: 20,
                      }}
                      className="pointer-events-none absolute right-5 top-1/2 -translate-y-1/2 select-none rounded-xl border-4 border-emerald-400 px-3 py-1 text-2xl font-black tracking-widest text-emerald-400"
                    >
                      SETTLED
                    </motion.div>
                  )}
                </AnimatePresence>

                <div className="relative z-10 flex items-center justify-between gap-3">
                  <div className="flex items-center gap-3">
                    <span
                      className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl text-sm font-extrabold text-zinc-950 ${avatarColor}`}
                    >
                      {p.name.charAt(0).toUpperCase()}
                    </span>
                    <div>
                      <div className="flex flex-wrap items-center gap-2">
                        <h3 className="text-base font-bold text-white">
                          {p.name}
                        </h3>
                        {title && (
                          <span className="inline-flex items-center gap-1 rounded-full bg-amber-500/15 px-2 py-0.5 text-[10px] font-bold text-amber-300">
                            {title === "Big Spender" ? (
                              <Crown className="h-3 w-3" />
                            ) : title === "Smart Saver" ? (
                              <Sparkles className="h-3 w-3" />
                            ) : (
                              <Trophy className="h-3 w-3" />
                            )}
                            {title}
                          </span>
                        )}
                        {p.isPaid && (
                          <span className="rounded-full bg-emerald-500/20 px-2 py-0.5 text-[10px] font-bold text-emerald-300">
                            Paid
                          </span>
                        )}
                      </div>
                      <p className="mt-0.5 text-xs text-zinc-400">
                        {personItems.length > 0
                          ? personItems.join(", ")
                          : "No assigned items"}
                      </p>
                    </div>
                  </div>

                  <p
                    className={`text-lg font-extrabold tabular-nums ${
                      p.isPaid
                        ? "text-emerald-400 line-through decoration-emerald-500/60"
                        : "text-white"
                    }`}
                  >
                    {formatINR(p.amountOwed)}
                  </p>
                </div>

                <div className="relative z-10 mt-3.5 flex flex-wrap items-center gap-2">
                  {!p.isPaid && p.amountOwed > 0 && (
                    <>
                      <motion.a
                        whileTap={{ scale: 0.94 }}
                        href={upiLink}
                        className="inline-flex items-center gap-1.5 rounded-xl bg-gradient-to-r from-emerald-500 to-teal-500 px-3.5 py-2 text-xs font-bold text-zinc-950 transition hover:brightness-110"
                      >
                        <ExternalLink className="h-3.5 w-3.5" />
                        Pay via UPI
                      </motion.a>

                      <motion.button
                        whileTap={{ scale: 0.94 }}
                        type="button"
                        onClick={() => {
                          playPop(true);
                          setQrParticipant(p);
                        }}
                        className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl border border-zinc-700 bg-zinc-950/70 px-3.5 py-2 text-xs font-semibold text-zinc-200 transition hover:border-zinc-500"
                      >
                        <QrCode className="h-3.5 w-3.5" />
                        Show QR
                      </motion.button>

                      <motion.button
                        whileTap={{ scale: 0.94 }}
                        type="button"
                        onClick={() => handleNudgeFriend(p)}
                        className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl border border-amber-500/30 bg-amber-500/10 px-3 py-2 text-xs font-semibold text-amber-300 transition hover:bg-amber-500/20"
                      >
                        <MessageCircle className="h-3.5 w-3.5" />
                        Nudge
                      </motion.button>
                    </>
                  )}

                  <motion.button
                    whileTap={{ scale: 0.93 }}
                    type="button"
                    onClick={(e) => togglePaid(p, e)}
                    disabled={togglingId === p.id}
                    className={`ml-auto inline-flex cursor-pointer items-center gap-1.5 rounded-xl px-3.5 py-2 text-xs font-semibold transition ${
                      p.isPaid
                        ? "border border-emerald-500/40 bg-emerald-500/15 text-emerald-300 hover:bg-emerald-500/25"
                        : "border border-zinc-700 bg-zinc-950/70 text-zinc-300 hover:border-emerald-500/50 hover:text-emerald-300"
                    }`}
                  >
                    {togglingId === p.id ? (
                      <Loader2 className="h-3.5 w-3.5 animate-spin" />
                    ) : p.isPaid ? (
                      <CheckCircle2 className="h-3.5 w-3.5" />
                    ) : (
                      <Circle className="h-3.5 w-3.5" />
                    )}
                    {p.isPaid ? "Mark Unpaid" : "Mark as Paid"}
                  </motion.button>
                </div>
              </motion.div>
            );
          })}
        </section>

        {/* Itemized Thermal Receipt Card with Zig-Zag Edge */}
        <section className="receipt-edge rounded-t-3xl border border-b-0 border-zinc-800/80 bg-zinc-900/85 p-5 shadow-xl backdrop-blur-md">
          <div className="mb-3 flex items-center justify-between">
            <h2 className="text-xs font-bold uppercase tracking-widest text-emerald-400">
              Itemized Receipt
            </h2>
            <span className="font-mono text-[10px] text-zinc-500">
              #{bill.id.slice(-6).toUpperCase()}
            </span>
          </div>

          <div className="divide-y divide-dashed divide-zinc-800 text-sm">
            {bill.items.map((item) => (
              <div
                key={item.id}
                className="flex items-center justify-between py-2.5"
              >
                <span className="text-zinc-200">
                  {item.name}{" "}
                  <span className="font-mono text-xs text-zinc-500">
                    &times;{item.quantity}
                  </span>
                </span>
                <span className="font-mono font-semibold text-white">
                  {formatINR(item.totalPrice)}
                </span>
              </div>
            ))}
          </div>

          <div className="mt-3 space-y-1.5 border-t border-dashed border-zinc-700 pt-3 font-mono text-xs text-zinc-400">
            <div className="flex justify-between">
              <span>Subtotal</span>
              <span>{formatINR(bill.subtotal)}</span>
            </div>
            <div className="flex justify-between">
              <span>Tax / Charges</span>
              <span>{formatINR(bill.tax)}</span>
            </div>
            {bill.discount > 0 && (
              <div className="flex justify-between text-emerald-400">
                <span>Discount</span>
                <span>-{formatINR(bill.discount)}</span>
              </div>
            )}
            <div className="flex justify-between pt-1.5 text-sm font-extrabold text-white">
              <span>Grand Total</span>
              <span className="text-emerald-400">
                {formatINR(bill.grandTotal)}
              </span>
            </div>
          </div>
        </section>
      </div>

      {/* 3D Interactive Tilt UPI QR Modal */}
      <AnimatePresence>
        {qrParticipant && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 px-4 backdrop-blur-sm"
            onClick={() => setQrParticipant(null)}
          >
            <motion.div
              initial={{ opacity: 0, scale: 0.86, y: 20 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.9, y: 12 }}
              transition={{ type: "spring", stiffness: 380, damping: 26 }}
              className="w-full max-w-sm rounded-3xl border border-zinc-800 bg-zinc-950 p-6 text-center text-zinc-100 shadow-2xl"
              onClick={(e) => e.stopPropagation()}
            >
              <div className="mb-4 flex items-center justify-between">
                <h3 className="text-base font-bold text-white">
                  Pay {bill.payerName} ({qrParticipant.name}&apos;s Share)
                </h3>
                <button
                  type="button"
                  onClick={() => setQrParticipant(null)}
                  className="cursor-pointer rounded-lg p-1 text-zinc-400 hover:bg-zinc-800 hover:text-white"
                  aria-label="Close modal"
                >
                  <X className="h-5 w-5" />
                </button>
              </div>

              {/* 3D Tilt Wrapper */}
              <div
                style={{ perspective: 900 }}
                className="mx-auto inline-block"
                onMouseMove={(e) => {
                  const rect = e.currentTarget.getBoundingClientRect();
                  const x = (e.clientX - rect.left) / rect.width - 0.5;
                  const y = (e.clientY - rect.top) / rect.height - 0.5;
                  setQrTilt({ rx: -y * 18, ry: x * 18 });
                }}
                onMouseLeave={() => setQrTilt({ rx: 0, ry: 0 })}
              >
                <motion.div
                  animate={{ rotateX: qrTilt.rx, rotateY: qrTilt.ry }}
                  transition={{ type: "spring", stiffness: 260, damping: 20 }}
                  className="rounded-2xl bg-white p-4 shadow-[0_12px_40px_rgba(16,185,129,0.28)]"
                >
                  <QRCodeSVG
                    value={buildUpiLink({
                      upiId: bill.payerUpiId,
                      payeeName: bill.payerName,
                      amount: qrParticipant.amountOwed,
                      note: `${bill.merchantName} Split`,
                    })}
                    size={200}
                  />
                </motion.div>
              </div>

              <p className="mt-4 text-2xl font-extrabold text-emerald-400">
                {formatINR(qrParticipant.amountOwed)}
              </p>
              <p className="mt-1 font-mono text-xs text-zinc-400">
                {bill.payerUpiId}
              </p>

              <div className="mt-5 flex gap-2">
                <button
                  type="button"
                  onClick={(e) => copyText(bill.payerUpiId, "modal-upi", e)}
                  className="flex-1 cursor-pointer rounded-xl border border-zinc-700 bg-zinc-900 py-2.5 text-xs font-semibold text-zinc-200 hover:border-zinc-500"
                >
                  {copiedKey === "modal-upi" ? "Copied UPI ID!" : "Copy UPI ID"}
                </button>
                <a
                  href={buildUpiLink({
                    upiId: bill.payerUpiId,
                    payeeName: bill.payerName,
                    amount: qrParticipant.amountOwed,
                    note: `${bill.merchantName} Split`,
                  })}
                  className="flex-1 rounded-xl bg-gradient-to-r from-emerald-500 to-teal-500 py-2.5 text-xs font-bold text-zinc-950 hover:brightness-110"
                >
                  Open UPI App
                </a>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </main>
  );
}