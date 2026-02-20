"use client";

import { useState, useEffect, useRef, useCallback } from "react";
import type { Keystroke } from "@/lib/typing/engine";

interface ReplayViewerProps {
  text: string;
  keystrokes: Keystroke[];
  totalDuration: number;
}

export function ReplayViewer({ text, keystrokes, totalDuration }: ReplayViewerProps) {
  const [playing, setPlaying] = useState(false);
  const [currentIndex, setCurrentIndex] = useState(0);
  const [speed, setSpeed] = useState(1);
  const timeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const chars = text.split("");

  const playFromIndex = useCallback(
    (startIdx: number) => {
      if (startIdx >= keystrokes.length) {
        setPlaying(false);
        return;
      }

      const current = keystrokes[startIdx];
      const next = keystrokes[startIdx + 1];

      setCurrentIndex(startIdx + 1);

      if (next) {
        const delay = (next.timestamp - current.timestamp) / speed;
        timeoutRef.current = setTimeout(() => {
          playFromIndex(startIdx + 1);
        }, Math.min(delay, 2000));
      } else {
        setPlaying(false);
      }
    },
    [keystrokes, speed]
  );

  const handlePlay = useCallback(() => {
    if (playing) {
      if (timeoutRef.current) clearTimeout(timeoutRef.current);
      setPlaying(false);
      return;
    }

    setPlaying(true);
    const startFrom = currentIndex >= keystrokes.length ? 0 : currentIndex;
    if (startFrom === 0) setCurrentIndex(0);
    playFromIndex(startFrom);
  }, [playing, currentIndex, keystrokes.length, playFromIndex]);

  const handleReset = useCallback(() => {
    if (timeoutRef.current) clearTimeout(timeoutRef.current);
    setPlaying(false);
    setCurrentIndex(0);
  }, []);

  useEffect(() => {
    return () => {
      if (timeoutRef.current) clearTimeout(timeoutRef.current);
    };
  }, []);

  const typedChars = keystrokes.slice(0, currentIndex);
  const buildDisplay = () => {
    const display: { char: string; status: "pending" | "correct" | "incorrect" | "current" }[] =
      chars.map((c) => ({ char: c, status: "pending" }));

    let charPos = 0;
    for (const ks of typedChars) {
      if (ks.key === "Backspace") {
        if (charPos > 0) charPos--;
        display[charPos] = { char: chars[charPos], status: "pending" };
      } else if (ks.key === " " || ks.key.length === 1) {
        if (charPos < chars.length) {
          display[charPos] = {
            char: chars[charPos],
            status: ks.correct ? "correct" : "incorrect",
          };
          charPos++;
        }
      }
    }

    if (charPos < chars.length) {
      display[charPos] = { ...display[charPos], status: "current" };
    }

    return display;
  };

  const display = buildDisplay();
  const progress = keystrokes.length > 0 ? (currentIndex / keystrokes.length) * 100 : 0;

  return (
    <div>
      <div
        className="font-mono text-base leading-relaxed p-4 rounded-xl mb-4 max-h-40 overflow-y-auto"
        style={{
          backgroundColor: "var(--color-bg-secondary)",
          fontFamily: "var(--font-typing)",
        }}
      >
        {display.map((d, i) => {
          let color = "var(--color-text-secondary)";
          if (d.status === "correct") color = "var(--color-text)";
          else if (d.status === "incorrect") color = "var(--color-error)";

          return (
            <span
              key={i}
              style={{
                color,
                borderBottom: d.status === "current" ? "2px solid var(--color-caret)" : "none",
              }}
            >
              {d.char}
            </span>
          );
        })}
      </div>

      <div className="flex items-center gap-4">
        <button
          onClick={handlePlay}
          className="px-4 py-1.5 rounded-lg text-sm font-medium transition-opacity hover:opacity-80 cursor-pointer"
          style={{
            backgroundColor: "var(--color-accent)",
            color: "var(--color-bg)",
          }}
        >
          {playing ? "pause" : currentIndex >= keystrokes.length ? "replay" : "play"}
        </button>
        <button
          onClick={handleReset}
          className="px-4 py-1.5 rounded-lg text-sm font-medium transition-opacity hover:opacity-80 cursor-pointer"
          style={{
            backgroundColor: "var(--color-bg-secondary)",
            color: "var(--color-text-secondary)",
          }}
        >
          reset
        </button>

        <div className="flex-1 h-1.5 rounded-full overflow-hidden" style={{ backgroundColor: "var(--color-bg-secondary)" }}>
          <div
            className="h-full rounded-full transition-all duration-100"
            style={{
              width: `${progress}%`,
              backgroundColor: "var(--color-accent)",
            }}
          />
        </div>

        <select
          value={speed}
          onChange={(e) => setSpeed(Number(e.target.value))}
          className="text-xs rounded-lg px-2 py-1 outline-none cursor-pointer"
          style={{
            backgroundColor: "var(--color-bg-secondary)",
            color: "var(--color-text-secondary)",
            border: "1px solid var(--color-border)",
          }}
        >
          <option value={0.5}>0.5x</option>
          <option value={1}>1x</option>
          <option value={2}>2x</option>
          <option value={4}>4x</option>
        </select>

        <span className="text-xs font-mono" style={{ color: "var(--color-text-secondary)" }}>
          {totalDuration.toFixed(1)}s
        </span>
      </div>
    </div>
  );
}
