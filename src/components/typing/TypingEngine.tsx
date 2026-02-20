"use client";

import { useEffect, useRef, useCallback } from "react";
import { useTypingStore } from "@/stores/typingStore";
import { useSettingsStore } from "@/stores/settingsStore";
import { WordDisplay } from "./WordDisplay";
import { LiveStats } from "./LiveStats";
import { ResultsCard } from "./ResultsCard";
import { ModeSelector } from "./ModeSelector";

export function TypingEngine() {
  const containerRef = useRef<HTMLDivElement>(null);
  const timerRef = useRef<ReturnType<typeof setInterval> | null>(null);

  const status = useTypingStore((s) => s.status);
  const words = useTypingStore((s) => s.words);
  const currentWordIndex = useTypingStore((s) => s.currentWordIndex);
  const currentCharIndex = useTypingStore((s) => s.currentCharIndex);
  const config = useTypingStore((s) => s.config);
  const correctChars = useTypingStore((s) => s.correctChars);
  const totalTyped = useTypingStore((s) => s.totalTyped);
  const elapsed = useTypingStore((s) => s.elapsed);
  const timeLeft = useTypingStore((s) => s.timeLeft);
  const result = useTypingStore((s) => s.result);
  const handleKeyPress = useTypingStore((s) => s.handleKeyPress);
  const tick = useTypingStore((s) => s.tick);
  const reset = useTypingStore((s) => s.reset);
  const fontSize = useSettingsStore((s) => s.fontSize);

  useEffect(() => {
    reset();
  }, [reset]);

  useEffect(() => {
    if (status === "running") {
      timerRef.current = setInterval(tick, 50);
    } else if (timerRef.current) {
      clearInterval(timerRef.current);
      timerRef.current = null;
    }
    return () => {
      if (timerRef.current) clearInterval(timerRef.current);
    };
  }, [status, tick]);

  const onKeyDown = useCallback(
    (e: KeyboardEvent) => {
      if (e.key === "Tab") {
        e.preventDefault();
        if (e.key === "Tab") {
          containerRef.current?.focus();
        }
        return;
      }

      if (e.key === "Enter" && status === "finished") {
        e.preventDefault();
        reset();
        return;
      }

      if (e.key === "Escape") {
        e.preventDefault();
        reset();
        return;
      }

      if (
        e.ctrlKey ||
        e.metaKey ||
        e.altKey ||
        e.key === "Shift" ||
        e.key === "CapsLock" ||
        e.key === "Control" ||
        e.key === "Alt" ||
        e.key === "Meta"
      ) {
        return;
      }

      e.preventDefault();
      handleKeyPress(e.key === " " ? " " : e.key);
    },
    [handleKeyPress, reset, status]
  );

  useEffect(() => {
    const el = containerRef.current;
    if (!el) return;
    el.addEventListener("keydown", onKeyDown);
    return () => el.removeEventListener("keydown", onKeyDown);
  }, [onKeyDown]);

  useEffect(() => {
    containerRef.current?.focus();
  }, [status]);

  return (
    <div className="w-full max-w-4xl mx-auto flex flex-col items-center gap-6">
      <ModeSelector />

      <div
        ref={containerRef}
        tabIndex={0}
        className="w-full outline-none rounded-2xl p-6 relative select-none"
        style={{ backgroundColor: "var(--color-bg)" }}
      >
        {status === "finished" && result ? (
          <ResultsCard result={result} onRestart={reset} />
        ) : (
          <>
            <LiveStats
              correctChars={correctChars}
              totalTyped={totalTyped}
              elapsed={elapsed}
              timeLeft={timeLeft}
              mode={config.mode}
              status={status}
            />
            <div className="mt-4">
              <WordDisplay
                words={words}
                currentWordIndex={currentWordIndex}
                currentCharIndex={currentCharIndex}
                status={status}
                fontSize={fontSize}
              />
            </div>
          </>
        )}
      </div>

      {status !== "running" && (
        <p
          className="text-xs tracking-wide"
          style={{ color: "var(--color-text-secondary)" }}
        >
          {status === "finished"
            ? "tab + enter to restart · esc to reset"
            : "esc to reset"}
        </p>
      )}
    </div>
  );
}
