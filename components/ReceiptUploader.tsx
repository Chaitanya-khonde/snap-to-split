"use client";

import { useRef, useState } from "react";
import { AnimatePresence, motion } from "motion/react";
import imageCompression from "browser-image-compression";
import { Camera, CheckCircle2, Loader2, Sparkles, Upload } from "lucide-react";
import { playPop, playScanComplete } from "@/lib/fx";
import type { ParsedReceipt } from "@/types/bill";

interface ReceiptUploaderProps {
  onParsed: (receipt: ParsedReceipt) => void;
}

export default function ReceiptUploader({ onParsed }: ReceiptUploaderProps) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [status, setStatus] = useState<
    "idle" | "compressing" | "scanning" | "done"
  >("idle");
  const [error, setError] = useState<string | null>(null);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [isDragging, setIsDragging] = useState(false);

  async function processFile(file: File) {
    playPop(true);
    setError(null);
    setPreviewUrl(URL.createObjectURL(file));

    try {
      setStatus("compressing");
      const compressed = await imageCompression(file, {
        maxSizeMB: 0.8,
        maxWidthOrHeight: 1600,
        useWebWorker: true,
      });

      setStatus("scanning");
      const formData = new FormData();
      formData.append("file", compressed, file.name);

      const res = await fetch("/api/parse-receipt", {
        method: "POST",
        body: formData,
      });

      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || "Failed to parse receipt.");
      }

      onParsed(data as ParsedReceipt);
      playScanComplete();
      setStatus("done");
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Something went wrong while scanning."
      );
      setStatus("idle");
    } finally {
      if (inputRef.current) inputRef.current.value = "";
    }
  }

  function handleFileChange(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (file) void processFile(file);
  }

  function handleDrop(e: React.DragEvent<HTMLDivElement>) {
    e.preventDefault();
    setIsDragging(false);
    const file = e.dataTransfer.files?.[0];
    if (file && file.type.startsWith("image/")) {
      void processFile(file);
    }
  }

  const isBusy = status === "compressing" || status === "scanning";

  return (
    <motion.div
      initial={{ opacity: 0, y: 14 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ type: "spring", stiffness: 280, damping: 24 }}
      onDragOver={(e) => {
        e.preventDefault();
        setIsDragging(true);
      }}
      onDragLeave={() => setIsDragging(false)}
      onDrop={handleDrop}
      className={`relative overflow-hidden rounded-3xl border-2 border-dashed p-6 text-center transition-all ${
        isDragging
          ? "scale-[1.01] border-emerald-400 bg-emerald-500/10"
          : "border-zinc-700/80 bg-zinc-900/70 backdrop-blur-md hover:border-emerald-500/60"
      }`}
    >
      <input
        ref={inputRef}
        type="file"
        accept="image/*"
        onChange={handleFileChange}
        className="hidden"
        disabled={isBusy}
      />

      <AnimatePresence mode="wait">
        {previewUrl ? (
          <motion.div
            key="preview"
            initial={{ opacity: 0, scale: 0.92 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0, scale: 0.92 }}
            className="mb-5 flex flex-col items-center"
          >
            <div className="relative overflow-hidden rounded-2xl border border-zinc-700/80 bg-zinc-950 p-1.5 shadow-2xl">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={previewUrl}
                alt="Receipt preview"
                className={`max-h-56 rounded-xl object-contain transition duration-300 ${
                  isBusy ? "brightness-75 contrast-125" : ""
                }`}
              />

              {isBusy && (
                <div className="pointer-events-none absolute inset-0 overflow-hidden rounded-xl bg-emerald-500/10">
                  <div className="animate-laser-scan absolute left-0 right-0 h-1 bg-emerald-400 shadow-[0_0_18px_4px_rgba(52,211,153,0.9)]" />
                </div>
              )}

              <AnimatePresence>
                {status === "done" && (
                  <motion.div
                    initial={{ scale: 0.6, opacity: 0, y: 8 }}
                    animate={{ scale: 1, opacity: 1, y: 0 }}
                    exit={{ scale: 0.6, opacity: 0 }}
                    transition={{ type: "spring", stiffness: 420, damping: 20 }}
                    className="absolute bottom-3 left-1/2 inline-flex -translate-x-1/2 items-center gap-1.5 rounded-full bg-emerald-500 px-3 py-1 text-xs font-bold text-zinc-950 shadow-lg"
                  >
                    <CheckCircle2 className="h-3.5 w-3.5" />
                    Scanned Cleanly
                  </motion.div>
                )}
              </AnimatePresence>
            </div>

            {isBusy && (
              <div className="mt-4 flex flex-wrap items-center justify-center gap-2 text-xs">
                <span
                  className={`rounded-full px-3 py-1 font-medium transition ${
                    status === "compressing"
                      ? "bg-emerald-500/20 text-emerald-300 ring-1 ring-emerald-500/40"
                      : "bg-zinc-800 text-zinc-400"
                  }`}
                >
                  1. Optimizing Photo
                </span>
                <span
                  className={`rounded-full px-3 py-1 font-medium transition ${
                    status === "scanning"
                      ? "bg-emerald-500/20 text-emerald-300 ring-1 ring-emerald-500/40"
                      : "bg-zinc-800 text-zinc-400"
                  }`}
                >
                  2. Gemini AI Reading Dishes &amp; GST
                </span>
              </div>
            )}
          </motion.div>
        ) : (
          <motion.div
            key="placeholder"
            initial={{ opacity: 0, scale: 0.9 }}
            animate={{ opacity: 1, scale: 1 }}
            className="mx-auto mb-4 flex h-14 w-14 items-center justify-center rounded-2xl bg-gradient-to-br from-emerald-500/20 to-cyan-500/20 text-emerald-400 ring-1 ring-emerald-500/30"
          >
            <Sparkles className="h-7 w-7" />
          </motion.div>
        )}
      </AnimatePresence>

      <motion.button
        whileHover={{ scale: 1.03 }}
        whileTap={{ scale: 0.95 }}
        type="button"
        onClick={() => inputRef.current?.click()}
        disabled={isBusy}
        className="inline-flex cursor-pointer items-center gap-2 rounded-2xl bg-gradient-to-r from-emerald-500 to-teal-500 px-6 py-3 text-sm font-bold text-zinc-950 shadow-lg shadow-emerald-500/20 transition hover:brightness-110 disabled:opacity-60"
      >
        {isBusy ? (
          <>
            <Loader2 className="h-4 w-4 animate-spin" />
            {status === "compressing"
              ? "Optimizing receipt..."
              : "Laser-scanning with Gemini..."}
          </>
        ) : (
          <>
            <Camera className="h-4 w-4" />
            {previewUrl ? "Scan Another Receipt" : "Snap or Drop Receipt"}
          </>
        )}
      </motion.button>

      <p className="mt-3 flex items-center justify-center gap-1.5 text-xs text-zinc-400">
        <Upload className="h-3.5 w-3.5" />
        Drag &amp; drop a bill photo here, or tap to open camera
      </p>

      <AnimatePresence>
        {error && (
          <motion.p
            initial={{ opacity: 0, y: -6 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0 }}
            className="mt-4 rounded-xl border border-red-500/30 bg-red-500/10 px-4 py-2.5 text-xs font-medium text-red-300"
          >
            {error}
          </motion.p>
        )}
      </AnimatePresence>
    </motion.div>
  );
}