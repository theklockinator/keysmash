"use client";

import { useRef, useLayoutEffect, useState } from "react";
import { WordState } from "@/lib/typing/engine";
import { Caret } from "./Caret";

interface WordDisplayProps {
  words: WordState[];
  currentWordIndex: number;
  currentCharIndex: number;
  status: "idle" | "running" | "finished";
  fontSize: number;
}

export function WordDisplay({
  words,
  currentWordIndex,
  currentCharIndex,
  status,
  fontSize,
}: WordDisplayProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const [caretPos, setCaretPos] = useState({ top: 0, left: 0 });
  const [visibleLineOffset, setVisibleLineOffset] = useState(0);

  useLayoutEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    const innerDiv = container.firstElementChild as HTMLElement;
    if (!innerDiv) return;

    const lineHeight = fontSize * 1.6;

    // 1. Update scroll offset
    const activeWord = container.querySelector(
      `[data-word="${currentWordIndex}"]`
    ) as HTMLElement | null;

    if (activeWord) {
      const innerRect = innerDiv.getBoundingClientRect();
      const wordRect = activeWord.getBoundingClientRect();
      const absoluteLineIndex = Math.round((wordRect.top - innerRect.top) / lineHeight);

      // Scroll when the active word reaches the second line (second-to-last in 3-line view)
      if (absoluteLineIndex > 1) {
        setVisibleLineOffset((absoluteLineIndex - 1) * lineHeight);
      }
    }

    // 2. Update caret position
    const activeCharId = `word-${currentWordIndex}-char-${currentCharIndex}`;
    let el = container.querySelector(`[data-id="${activeCharId}"]`) as HTMLElement | null;

    if (!el) {
      const lastCharId = `word-${currentWordIndex}-char-${currentCharIndex - 1}`;
      el = container.querySelector(`[data-id="${lastCharId}"]`) as HTMLElement | null;
      if (el) {
        const rect = el.getBoundingClientRect();
        const innerRect = innerDiv.getBoundingClientRect();
        setCaretPos({
          top: rect.top - innerRect.top,
          left: rect.left - innerRect.left + rect.width,
        });
      }
    } else {
      const rect = el.getBoundingClientRect();
      const innerRect = innerDiv.getBoundingClientRect();
      setCaretPos({
        top: rect.top - innerRect.top,
        left: rect.left - innerRect.left,
      });
    }
  }, [currentWordIndex, currentCharIndex, words, fontSize]);

  return (
    <div
      ref={containerRef}
      className="relative overflow-hidden"
      style={{
        fontSize,
        lineHeight: 1.6,
        fontFamily: "var(--font-typing)",
        height: `${fontSize * 1.6 * 3}px`,
      }}
    >
      <div
        className="relative transition-transform duration-100 ease-out"
        style={{ transform: `translateY(-${visibleLineOffset}px)` }}
      >
        {status !== "finished" && (
          <Caret top={caretPos.top} left={caretPos.left} />
        )}
        {words.map((word, wi) => (
          <span
            key={wi}
            data-word={wi}
            className="mr-[0.5em] inline-block"
          >
            {word.chars.map((char, ci) => {
              let color = "var(--color-text-secondary)";
              if (char.status === "correct") color = "var(--color-text)";
              else if (char.status === "incorrect") color = "var(--color-error)";
              else if (char.status === "extra") color = "var(--color-error)";

              if (wi < currentWordIndex && word.hasError && char.status === "pending") {
                color = "var(--color-error)";
              }

              return (
                <span
                  key={ci}
                  data-id={`word-${wi}-char-${ci}`}
                  style={{
                    color,
                    textDecoration: char.status === "extra" ? "line-through" : undefined,
                    opacity: char.status === "extra" ? 0.7 : 1,
                  }}
                >
                  {char.char}
                </span>
              );
            })}
          </span>
        ))}
      </div>
    </div>
  );
}
