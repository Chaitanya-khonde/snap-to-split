"use client";

import { useState } from "react";
import { motion } from "motion/react";
import { Check, Download } from "lucide-react";
import { playPop } from "@/lib/fx";
import { formatINR } from "@/lib/upi";

interface ShareCardProps {
  merchantName: string;
  payerName: string;
  payerUpiId: string;
  grandTotal: number;
  participants: {
    id: string;
    name: string;
    amountOwed: number;
    isPaid: boolean;
  }[];
  squadTitles: Map<string, string>;
}

const BAR_COLORS = [
  "#10b981",
  "#8b5cf6",
  "#f59e0b",
  "#f43f5e",
  "#0ea5e9",
  "#ec4899",
  "#06b6d4",
  "#84cc16",
];

function drawRoundedRect(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number
) {
  const radius = Math.min(r, w / 2, h / 2);
  ctx.beginPath();
  ctx.moveTo(x + radius, y);
  ctx.arcTo(x + w, y, x + w, y + h, radius);
  ctx.arcTo(x + w, y + h, x, y + h, radius);
  ctx.arcTo(x, y + h, x, y, radius);
  ctx.arcTo(x, y, x + w, y, radius);
  ctx.closePath();
}

export default function ShareCardButton({
  merchantName,
  payerName,
  payerUpiId,
  grandTotal,
  participants,
  squadTitles,
}: ShareCardProps) {
  const [done, setDone] = useState(false);

  function handleDownload() {
    playPop(true);

    const width = 900;
    const rowHeight = 76;
    const height = Math.max(760, 460 + participants.length * rowHeight);

    const canvas = document.createElement("canvas");
    canvas.width = width;
    canvas.height = height;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    // Background gradient
    const bg = ctx.createLinearGradient(0, 0, width, height);
    bg.addColorStop(0, "#070b11");
    bg.addColorStop(0.5, "#0d161a");
    bg.addColorStop(1, "#120e1e");
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, width, height);

    // Subtle glowing radial accent
    const glow = ctx.createRadialGradient(180, 120, 20, 180, 120, 420);
    glow.addColorStop(0, "rgba(16, 185, 129, 0.24)");
    glow.addColorStop(1, "rgba(16, 185, 129, 0)");
    ctx.fillStyle = glow;
    ctx.fillRect(0, 0, width, height);

    // Main Card Container
    drawRoundedRect(ctx, 56, 56, width - 112, height - 112, 36);
    ctx.fillStyle = "rgba(24, 24, 27, 0.88)";
    ctx.fill();
    ctx.strokeStyle = "rgba(63, 63, 70, 0.8)";
    ctx.lineWidth = 2;
    ctx.stroke();

    // Top Badge
    ctx.fillStyle = "#34d399";
    ctx.font = "bold 20px system-ui, -apple-system, sans-serif";
    ctx.fillText("SNAP-TO-SPLIT  •  SQUAD RECEIPT", 104, 124);

    // Merchant Name
    ctx.fillStyle = "#ffffff";
    ctx.font = "800 44px system-ui, -apple-system, sans-serif";
    const safeMerchant =
      merchantName.length > 24
        ? `${merchantName.slice(0, 23)}…`
        : merchantName;
    ctx.fillText(safeMerchant, 104, 184);

    // Sub-info
    ctx.fillStyle = "#a1a1aa";
    ctx.font = "500 22px system-ui, -apple-system, sans-serif";
    ctx.fillText(`Paid by ${payerName}  •  UPI: ${payerUpiId}`, 104, 224);

    // Grand Total Pill
    drawRoundedRect(ctx, 104, 256, width - 208, 86, 22);
    ctx.fillStyle = "rgba(16, 185, 129, 0.14)";
    ctx.fill();
    ctx.strokeStyle = "rgba(16, 185, 129, 0.4)";
    ctx.lineWidth = 1.5;
    ctx.stroke();

    ctx.fillStyle = "#a7f3d0";
    ctx.font = "600 20px system-ui, -apple-system, sans-serif";
    ctx.fillText("GRAND TOTAL", 136, 307);

    ctx.fillStyle = "#34d399";
    ctx.font = "800 38px system-ui, -apple-system, sans-serif";
    ctx.textAlign = "right";
    ctx.fillText(formatINR(grandTotal), width - 136, 312);
    ctx.textAlign = "left";

    // Multi-color split bar
    const barX = 104;
    const barY = 368;
    const barW = width - 208;
    const barH = 18;
    drawRoundedRect(ctx, barX, barY, barW, barH, 9);
    ctx.fillStyle = "#27272a";
    ctx.fill();

    ctx.save();
    drawRoundedRect(ctx, barX, barY, barW, barH, 9);
    ctx.clip();
    let cursorX = barX;
    participants.forEach((p, idx) => {
      const segW = grandTotal > 0 ? (p.amountOwed / grandTotal) * barW : 0;
      if (segW > 0) {
        ctx.fillStyle = BAR_COLORS[idx % BAR_COLORS.length];
        ctx.fillRect(cursorX, barY, segW, barH);
        cursorX += segW;
      }
    });
    ctx.restore();

    // Participant Rows
    let rowY = 424;
    participants.forEach((p, idx) => {
      const color = BAR_COLORS[idx % BAR_COLORS.length];
      const title = squadTitles.get(p.id);

      // Colored avatar circle
      ctx.beginPath();
      ctx.arc(128, rowY + 18, 22, 0, Math.PI * 2);
      ctx.fillStyle = color;
      ctx.fill();

      ctx.fillStyle = "#09090b";
      ctx.font = "800 22px system-ui, -apple-system, sans-serif";
      ctx.textAlign = "center";
      ctx.fillText(p.name.charAt(0).toUpperCase(), 128, rowY + 26);
      ctx.textAlign = "left";

      // Name + Title
      ctx.fillStyle = "#ffffff";
      ctx.font = "700 26px system-ui, -apple-system, sans-serif";
      ctx.fillText(p.name, 168, rowY + 16);

      const subtitle = [
        title ? `★ ${title}` : null,
        p.isPaid ? "SETTLED ✓" : "PENDING",
      ]
        .filter(Boolean)
        .join("  •  ");
      ctx.fillStyle = p.isPaid ? "#34d399" : "#f59e0b";
      ctx.font = "600 17px system-ui, -apple-system, sans-serif";
      ctx.fillText(subtitle, 168, rowY + 42);

      // Amount
      ctx.fillStyle = p.isPaid ? "#34d399" : "#ffffff";
      ctx.font = "800 28px system-ui, -apple-system, sans-serif";
      ctx.textAlign = "right";
      ctx.fillText(formatINR(p.amountOwed), width - 104, rowY + 26);
      ctx.textAlign = "left";

      // Divider
      if (idx < participants.length - 1) {
        ctx.strokeStyle = "rgba(63, 63, 70, 0.5)";
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.moveTo(104, rowY + 58);
        ctx.lineTo(width - 104, rowY + 58);
        ctx.stroke();
      }

      rowY += rowHeight;
    });

    // Footer
    ctx.fillStyle = "#71717a";
    ctx.font = "500 18px system-ui, -apple-system, sans-serif";
    ctx.textAlign = "center";
    ctx.fillText("Split with zero math drama • Snap-to-Split", width / 2, height - 86);

    // Download PNG
    const link = document.createElement("a");
    link.download = `${merchantName.toLowerCase().replace(/[^a-z0-9]+/g, "-") || "squad"}-split.png`;
    link.href = canvas.toDataURL("image/png");
    link.click();

    setDone(true);
    window.setTimeout(() => setDone(false), 2200);
  }

  return (
    <motion.button
      whileTap={{ scale: 0.94 }}
      type="button"
      onClick={handleDownload}
      className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl border border-violet-500/40 bg-violet-500/15 px-3.5 py-2 text-xs font-bold text-violet-200 transition hover:bg-violet-500/25"
    >
      {done ? (
        <>
          <Check className="h-3.5 w-3.5 text-emerald-400" />
          Card Saved!
        </>
      ) : (
        <>
          <Download className="h-3.5 w-3.5" />
          Story Card
        </>
      )}
    </motion.button>
  );
}