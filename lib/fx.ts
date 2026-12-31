let audioCtx: AudioContext | null = null;
const STORAGE_KEY = "snap-to-split-muted";

export function isSoundMuted(): boolean {
  if (typeof window === "undefined") return false;
  return window.localStorage.getItem(STORAGE_KEY) === "1";
}

export function setSoundMuted(muted: boolean): void {
  if (typeof window === "undefined") return;
  window.localStorage.setItem(STORAGE_KEY, muted ? "1" : "0");
}

function getCtx(): AudioContext | null {
  if (typeof window === "undefined" || isSoundMuted()) return null;
  if (!audioCtx) {
    const AudioCtx =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext?: typeof AudioContext })
        .webkitAudioContext;
    if (!AudioCtx) return null;
    audioCtx = new AudioCtx();
  }
  if (audioCtx.state === "suspended") {
    void audioCtx.resume();
  }
  return audioCtx;
}

function vibrate(pattern: number | number[]) {
  if (typeof navigator !== "undefined" && "vibrate" in navigator) {
    navigator.vibrate(pattern);
  }
}

function playTone(
  freq: number,
  duration: number,
  type: OscillatorType = "sine",
  volume = 0.08,
  delay = 0
) {
  const ctx = getCtx();
  if (!ctx) return;

  const now = ctx.currentTime + delay;
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();

  osc.type = type;
  osc.frequency.setValueAtTime(freq, now);

  gain.gain.setValueAtTime(0.0001, now);
  gain.gain.exponentialRampToValueAtTime(volume, now + 0.01);
  gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);

  osc.connect(gain);
  gain.connect(ctx.destination);

  osc.start(now);
  osc.stop(now + duration + 0.02);
}

/** Crisp tactile pop when painting a dish or bumping portion multipliers */
export function playPop(pitchUp = true) {
  vibrate(12);
  playTone(pitchUp ? 520 : 340, 0.075, "triangle", 0.09);
  playTone(pitchUp ? 760 : 240, 0.07, "sine", 0.06, 0.035);
}

/** Short wooden peg click for Bill Roulette spinning */
export function playTick() {
  vibrate(6);
  playTone(950, 0.028, "square", 0.035);
}

/** Two-tone futuristic chime when Gemini finishes scanning a receipt */
export function playScanComplete() {
  vibrate([15, 40, 20]);
  playTone(587.33, 0.14, "sine", 0.08, 0);
  playTone(880, 0.22, "sine", 0.09, 0.11);
}

/** Satisfying register chime when marking a friend as Paid */
export function playPaidChime() {
  vibrate([18, 30, 18]);
  playTone(659.25, 0.12, "triangle", 0.08, 0);
  playTone(987.77, 0.24, "sine", 0.09, 0.09);
}

/** Celebratory triad for Roulette win or 100% Settled confetti */
export function playFanfare() {
  vibrate([20, 40, 20, 40, 50]);
  playTone(523.25, 0.16, "triangle", 0.08, 0);
  playTone(659.25, 0.16, "triangle", 0.08, 0.1);
  playTone(783.99, 0.2, "triangle", 0.09, 0.2);
  playTone(1046.5, 0.38, "sine", 0.1, 0.31);
}