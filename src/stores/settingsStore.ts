import { create } from "zustand";
import { persist } from "zustand/middleware";
import { Theme, defaultTheme } from "@/lib/themes/presets";

export type CursorStyle = "line" | "block" | "underline";
export type SoundPack = "none" | "mechanical" | "soft" | "typewriter";

export interface SettingsState {
  theme: Theme;
  fontFamily: string;
  fontSize: number;
  cursorStyle: CursorStyle;
  smoothCaret: boolean;
  soundPack: SoundPack;
  showLiveWpm: boolean;
  showTimer: boolean;
  showProgressBar: boolean;
  focusMode: boolean;
  setTheme: (theme: Theme) => void;
  setFontFamily: (font: string) => void;
  setFontSize: (size: number) => void;
  setCursorStyle: (style: CursorStyle) => void;
  setSmoothCaret: (smooth: boolean) => void;
  setSoundPack: (pack: SoundPack) => void;
  setShowLiveWpm: (show: boolean) => void;
  setShowTimer: (show: boolean) => void;
  setShowProgressBar: (show: boolean) => void;
  setFocusMode: (focus: boolean) => void;
}

export const useSettingsStore = create<SettingsState>()(
  persist(
    (set) => ({
      theme: defaultTheme,
      fontFamily: "'Geist Mono', monospace",
      fontSize: 24,
      cursorStyle: "line",
      smoothCaret: true,
      soundPack: "none",
      showLiveWpm: true,
      showTimer: true,
      showProgressBar: true,
      focusMode: false,
      setTheme: (theme) => set({ theme }),
      setFontFamily: (fontFamily) => set({ fontFamily }),
      setFontSize: (fontSize) => set({ fontSize }),
      setCursorStyle: (cursorStyle) => set({ cursorStyle }),
      setSmoothCaret: (smoothCaret) => set({ smoothCaret }),
      setSoundPack: (soundPack) => set({ soundPack }),
      setShowLiveWpm: (showLiveWpm) => set({ showLiveWpm }),
      setShowTimer: (showTimer) => set({ showTimer }),
      setShowProgressBar: (showProgressBar) => set({ showProgressBar }),
      setFocusMode: (focusMode) => set({ focusMode }),
    }),
    { name: "keysmash-settings" }
  )
);
