import type { Keystroke } from "./engine";

export interface AntiCheatResult {
  suspicious: boolean;
  reasons: string[];
}

const MAX_REALISTIC_WPM = 250;
const MIN_KEYSTROKE_INTERVAL_MS = 15;
const TIMING_UNIFORMITY_THRESHOLD = 0.05;

export function analyzeReplay(
  keystrokes: Keystroke[],
  wpm: number,
  accuracy: number
): AntiCheatResult {
  const reasons: string[] = [];

  if (wpm > MAX_REALISTIC_WPM) {
    reasons.push(`WPM (${wpm}) exceeds realistic maximum`);
  }

  if (keystrokes.length < 10) {
    return { suspicious: false, reasons: [] };
  }

  const intervals: number[] = [];
  for (let i = 1; i < keystrokes.length; i++) {
    const interval = keystrokes[i].timestamp - keystrokes[i - 1].timestamp;
    if (interval > 0) intervals.push(interval);
  }

  const tooFast = intervals.filter((i) => i < MIN_KEYSTROKE_INTERVAL_MS);
  if (tooFast.length > intervals.length * 0.2) {
    reasons.push("Too many impossibly fast keystrokes");
  }

  if (intervals.length > 10) {
    const mean = intervals.reduce((a, b) => a + b, 0) / intervals.length;
    const variance =
      intervals.reduce((sum, v) => sum + Math.pow(v - mean, 2), 0) /
      intervals.length;
    const cv = Math.sqrt(variance) / mean;
    if (cv < TIMING_UNIFORMITY_THRESHOLD) {
      reasons.push("Typing timing suspiciously uniform (possible bot)");
    }
  }

  const hasBackspace = keystrokes.some((k) => k.key === "Backspace");
  if (!hasBackspace && accuracy === 100 && wpm > 100) {
    reasons.push("Perfect accuracy with no corrections at high speed");
  }

  return {
    suspicious: reasons.length > 0,
    reasons,
  };
}
