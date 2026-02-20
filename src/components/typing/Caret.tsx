"use client";

import { motion } from "framer-motion";
import { useSettingsStore } from "@/stores/settingsStore";

interface CaretProps {
  top: number;
  left: number;
}

export function Caret({ top, left }: CaretProps) {
  const style = useSettingsStore((s) => s.cursorStyle);
  const smooth = useSettingsStore((s) => s.smoothCaret);

  const baseStyles: React.CSSProperties = {
    position: "absolute",
    backgroundColor: "var(--color-caret)",
    zIndex: 10,
    borderRadius: style === "block" ? 2 : 1,
    pointerEvents: "none",
  };

  if (style === "line") {
    Object.assign(baseStyles, { width: 2, height: "1.4em" });
  } else if (style === "block") {
    Object.assign(baseStyles, {
      width: "0.6em",
      height: "1.4em",
      opacity: 0.4,
    });
  } else {
    Object.assign(baseStyles, {
      width: "0.6em",
      height: 3,
    });
  }

  const animatedTop = style === "underline" ? top + 28 : top;

  if (smooth) {
    return (
      <motion.div
        style={baseStyles}
        animate={{ top: animatedTop, left }}
        transition={{ type: "spring", stiffness: 800, damping: 45, mass: 0.3 }}
      />
    );
  }

  return (
    <div style={{ ...baseStyles, top: animatedTop, left }} />
  );
}
