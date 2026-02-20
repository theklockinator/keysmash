"use client";

import { calculateWpm, calculateAccuracy } from "@/lib/typing/engine";
import { useSettingsStore } from "@/stores/settingsStore";

interface LiveStatsProps {
  correctChars: number;
  totalTyped: number;
  elapsed: number;
  timeLeft: number;
  mode: "time" | "words" | "ranked";
  status: "idle" | "running" | "finished";
}

export function LiveStats({
  correctChars,
  totalTyped,
  elapsed,
  timeLeft,
  mode,
  status,
}: LiveStatsProps) {
  const showLiveWpm = useSettingsStore((s) => s.showLiveWpm);
  const showTimer = useSettingsStore((s) => s.showTimer);

  const wpm = calculateWpm(correctChars, elapsed);
  const accuracy = calculateAccuracy(correctChars, totalTyped);

  if (status === "idle") {
    return (
      <div className="flex items-center gap-6 h-10" style={{ color: "var(--color-text-secondary)" }}>
        <span className="text-sm tracking-wide">start typing...</span>
      </div>
    );
  }

  if (status === "finished") return null;

  return (
    <div className="flex items-center gap-6 h-10" style={{ color: "var(--color-accent)" }}>
      {showTimer && mode === "time" && (
        <span className="text-2xl font-mono tabular-nums font-bold">
          {Math.ceil(timeLeft)}
        </span>
      )}
      {showTimer && mode === "words" && (
        <span className="text-2xl font-mono tabular-nums font-bold">
          {Math.floor(elapsed)}s
        </span>
      )}
      {showLiveWpm && status === "running" && (
        <span className="text-2xl font-mono tabular-nums">{wpm}</span>
      )}
      {showLiveWpm && status === "running" && (
        <span className="text-lg font-mono tabular-nums opacity-70">{accuracy}%</span>
      )}
    </div>
  );
}
