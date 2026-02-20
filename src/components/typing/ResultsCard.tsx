"use client";

import { useEffect, useRef, useState } from "react";
import { motion } from "framer-motion";
import { TestResult } from "@/lib/typing/engine";
import { saveTestResult } from "@/lib/typing/saveResult";
import { useAuthStore } from "@/stores/authStore";
import { WpmHistoryChart } from "./WpmHistoryChart";

interface ResultsCardProps {
  result: TestResult;
  onRestart: () => void;
}

export function ResultsCard({ result, onRestart }: ResultsCardProps) {
  const user = useAuthStore((s) => s.user);
  const [saved, setSaved] = useState(false);
  const [saving, setSaving] = useState(false);
  const saveAttempted = useRef(false);

  useEffect(() => {
    if (!user || saveAttempted.current) return;
    saveAttempted.current = true;
    setSaving(true);
    saveTestResult(result).then((ok) => {
      setSaved(ok);
      setSaving(false);
    });
  }, [user, result]);

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.4, ease: "easeOut" }}
      className="w-full"
    >
      <div className="grid grid-cols-2 md:grid-cols-4 gap-6 mb-8">
        <StatBlock label="wpm" value={result.wpm} accent />
        <StatBlock label="accuracy" value={`${result.accuracy}%`} accent />
        <StatBlock label="raw" value={result.rawWpm} />
        <StatBlock label="consistency" value={`${result.consistency}%`} />
      </div>

      <div className="grid grid-cols-3 gap-4 mb-8 text-sm">
        <MiniStat label="correct" value={result.correctChars} color="var(--color-correct)" />
        <MiniStat label="incorrect" value={result.incorrectChars} color="var(--color-error)" />
        <MiniStat label="extra" value={result.extraChars} color="var(--color-error)" />
      </div>

      {result.wpmHistory.length > 1 && (
        <div className="mb-8 h-40">
          <WpmHistoryChart wpmHistory={result.wpmHistory} />
        </div>
      )}

      <div className="flex items-center gap-3 text-sm" style={{ color: "var(--color-text-secondary)" }}>
        <span>
          {result.mode === "time"
            ? `${result.config.duration}s`
            : `${result.config.wordCount} words`}
        </span>
        <span>·</span>
        <span>{result.duration.toFixed(1)}s</span>
        {user && (
          <>
            <span>·</span>
            <span>{saving ? "saving..." : saved ? "saved" : "not saved"}</span>
          </>
        )}
      </div>

      <button
        onClick={onRestart}
        className="mt-6 px-6 py-2 rounded-lg text-sm font-medium transition-all duration-200 hover:opacity-80 cursor-pointer"
        style={{
          backgroundColor: "var(--color-accent)",
          color: "var(--color-bg)",
        }}
      >
        restart (tab + enter)
      </button>
    </motion.div>
  );
}

function StatBlock({
  label,
  value,
  accent,
}: {
  label: string;
  value: string | number;
  accent?: boolean;
}) {
  return (
    <div className="flex flex-col gap-1">
      <span
        className="text-xs tracking-widest uppercase"
        style={{ color: "var(--color-text-secondary)" }}
      >
        {label}
      </span>
      <span
        className="text-3xl md:text-4xl font-mono tabular-nums font-bold"
        style={{ color: accent ? "var(--color-accent)" : "var(--color-text)" }}
      >
        {value}
      </span>
    </div>
  );
}

function MiniStat({
  label,
  value,
  color,
}: {
  label: string;
  value: number;
  color: string;
}) {
  return (
    <div className="flex items-center gap-2">
      <span
        className="text-xs tracking-wide uppercase"
        style={{ color: "var(--color-text-secondary)" }}
      >
        {label}
      </span>
      <span className="font-mono tabular-nums" style={{ color }}>
        {value}
      </span>
    </div>
  );
}
