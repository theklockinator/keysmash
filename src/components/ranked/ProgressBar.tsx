"use client";

import { motion } from "framer-motion";

interface ProgressBarProps {
  username: string;
  progress: number;
  wpm: number;
  isMe: boolean;
  finished: boolean;
}

export function ProgressBar({ username, progress, wpm, isMe, finished }: ProgressBarProps) {
  return (
    <div className="flex items-center gap-3">
      <span
        className="text-sm font-medium w-24 truncate text-right"
        style={{
          color: isMe ? "var(--color-accent)" : "var(--color-text)",
        }}
      >
        {username}
      </span>
      <div
        className="flex-1 h-6 rounded-full overflow-hidden relative"
        style={{ backgroundColor: "var(--color-bg-secondary)" }}
      >
        <motion.div
          className="h-full rounded-full"
          style={{
            backgroundColor: isMe ? "var(--color-accent)" : "var(--color-text-secondary)",
            opacity: finished ? 1 : 0.7,
          }}
          initial={{ width: 0 }}
          animate={{ width: `${Math.min(100, progress)}%` }}
          transition={{ type: "spring", stiffness: 200, damping: 30 }}
        />
        {progress > 5 && (
          <span
            className="absolute left-2 top-1/2 -translate-y-1/2 text-xs font-mono"
            style={{ color: "var(--color-bg)" }}
          >
            {wpm} wpm
          </span>
        )}
      </div>
      <span
        className="text-xs font-mono w-12"
        style={{ color: "var(--color-text-secondary)" }}
      >
        {Math.round(progress)}%
      </span>
    </div>
  );
}
