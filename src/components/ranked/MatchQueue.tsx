"use client";

import { motion } from "framer-motion";
import { getEloRange } from "@/lib/ranked/matchmaking";

interface MatchQueueProps {
  queueCount: number;
  queueTime: number;
  userElo: number;
  onCancel: () => void;
}

export function MatchQueue({ queueCount, queueTime, userElo, onCancel }: MatchQueueProps) {
  const range = getEloRange(queueTime);
  const eloLow = Math.max(0, userElo - range);
  const eloHigh = userElo + range;

  return (
    <motion.div
      initial={{ opacity: 0, scale: 0.95 }}
      animate={{ opacity: 1, scale: 1 }}
      className="text-center"
    >
      <div className="mb-6">
        <div className="relative w-16 h-16 mx-auto mb-4">
          <div
            className="absolute inset-0 rounded-full animate-ping opacity-20"
            style={{ backgroundColor: "var(--color-accent)" }}
          />
          <div
            className="absolute inset-0 rounded-full animate-pulse"
            style={{ backgroundColor: "var(--color-accent)", opacity: 0.3 }}
          />
          <div
            className="relative w-16 h-16 rounded-full flex items-center justify-center text-xl font-bold"
            style={{
              backgroundColor: "var(--color-bg-secondary)",
              color: "var(--color-accent)",
              border: "2px solid var(--color-accent)",
            }}
          >
            {queueCount}
          </div>
        </div>

        <p className="text-lg font-medium" style={{ color: "var(--color-text)" }}>
          finding opponent...
        </p>
        <p className="text-sm mt-1" style={{ color: "var(--color-text-secondary)" }}>
          {queueCount} in queue · {formatTime(queueTime)}
        </p>

        <div
          className="mt-4 inline-flex items-center gap-2 px-4 py-2 rounded-lg text-xs font-mono"
          style={{
            backgroundColor: "var(--color-bg-secondary)",
            border: "1px solid var(--color-border)",
          }}
        >
          <span style={{ color: "var(--color-text-secondary)" }}>
            searching
          </span>
          <span style={{ color: "var(--color-accent)" }}>
            ±{Math.round(range)}
          </span>
          <span style={{ color: "var(--color-text-secondary)" }}>
            ELO ({eloLow}–{eloHigh})
          </span>
        </div>

        {queueTime >= 10 && (
          <p
            className="mt-2 text-[11px]"
            style={{ color: "var(--color-text-secondary)", opacity: 0.6 }}
          >
            range expands over time to find a match faster
          </p>
        )}
      </div>

      <button
        onClick={onCancel}
        className="px-6 py-2 rounded-lg text-sm font-medium transition-opacity hover:opacity-80 cursor-pointer"
        style={{
          backgroundColor: "var(--color-bg-secondary)",
          color: "var(--color-text-secondary)",
          border: "1px solid var(--color-border)",
        }}
      >
        cancel
      </button>
    </motion.div>
  );
}

function formatTime(seconds: number): string {
  const m = Math.floor(seconds / 60);
  const s = seconds % 60;
  return m > 0 ? `${m}:${s.toString().padStart(2, "0")}` : `${s}s`;
}
