"use client";

export type ThemeKey = "emerald" | "sunset" | "violet";

export const THEMES: Record<
  ThemeKey,
  { label: string; dot: string; orb1: string; orb2: string; orb3: string }
> = {
  emerald: {
    label: "Emerald",
    dot: "bg-emerald-400",
    orb1: "bg-emerald-500/20",
    orb2: "bg-violet-500/18",
    orb3: "bg-cyan-500/12",
  },
  sunset: {
    label: "Sunset",
    dot: "bg-amber-400",
    orb1: "bg-amber-500/20",
    orb2: "bg-rose-500/20",
    orb3: "bg-orange-500/12",
  },
  violet: {
    label: "Cyber",
    dot: "bg-violet-400",
    orb1: "bg-violet-500/24",
    orb2: "bg-fuchsia-500/18",
    orb3: "bg-sky-500/14",
  },
};

const THEME_STORAGE_KEY = "snap-to-split-theme";

export function getSavedTheme(): ThemeKey {
  if (typeof window === "undefined") return "emerald";
  const saved = window.localStorage.getItem(THEME_STORAGE_KEY);
  if (saved === "emerald" || saved === "sunset" || saved === "violet") {
    return saved;
  }
  return "emerald";
}

export function saveTheme(theme: ThemeKey) {
  if (typeof window !== "undefined") {
    window.localStorage.setItem(THEME_STORAGE_KEY, theme);
  }
}

export default function AmbientBackground({ theme }: { theme: ThemeKey }) {
  const active = THEMES[theme] ?? THEMES.emerald;

  return (
    <div className="pointer-events-none fixed inset-0 z-0 overflow-hidden bg-[#070b11]">
      <div
        className={`animate-orb-1 absolute -left-24 -top-24 h-96 w-96 rounded-full blur-[110px] transition-colors duration-700 ${active.orb1}`}
      />
      <div
        className={`animate-orb-2 absolute -bottom-28 -right-24 h-[26rem] w-[26rem] rounded-full blur-[120px] transition-colors duration-700 ${active.orb2}`}
      />
      <div
        className={`animate-orb-1 absolute left-1/2 top-1/2 h-72 w-72 -translate-x-1/2 -translate-y-1/2 rounded-full blur-[120px] transition-colors duration-700 ${active.orb3}`}
      />
    </div>
  );
}