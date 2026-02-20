export type TestMode = "time" | "words" | "ranked";
export type TestStatus = "idle" | "running" | "finished";

export interface Keystroke {
  key: string;
  timestamp: number;
  correct: boolean;
  index: number;
}

export interface CharState {
  char: string;
  status: "pending" | "correct" | "incorrect" | "extra";
}

export interface WordState {
  chars: CharState[];
  completed: boolean;
  hasError: boolean;
}

export interface TestConfig {
  mode: TestMode;
  duration: number;   // seconds for time mode, 0 for words
  wordCount: number;  // 0 for time mode, count for words mode
}

export interface TestResult {
  wpm: number;
  rawWpm: number;
  accuracy: number;
  consistency: number;
  correctChars: number;
  incorrectChars: number;
  extraChars: number;
  missedChars: number;
  totalChars: number;
  duration: number;
  mode: TestMode;
  config: TestConfig;
  keystrokes: Keystroke[];
  wpmHistory: number[];
}

export function generateWords(wordList: string[], count: number): string[] {
  const words: string[] = [];
  for (let i = 0; i < count; i++) {
    words.push(wordList[Math.floor(Math.random() * wordList.length)]);
  }
  return words;
}

export function initWordStates(words: string[]): WordState[] {
  return words.map((word) => ({
    chars: word.split("").map((char) => ({
      char,
      status: "pending" as const,
    })),
    completed: false,
    hasError: false,
  }));
}

export function calculateWpm(
  correctChars: number,
  elapsedSeconds: number
): number {
  if (elapsedSeconds <= 0) return 0;
  return Math.round((correctChars / 5) / (elapsedSeconds / 60));
}

export function calculateRawWpm(
  totalChars: number,
  elapsedSeconds: number
): number {
  if (elapsedSeconds <= 0) return 0;
  return Math.round((totalChars / 5) / (elapsedSeconds / 60));
}

export function calculateAccuracy(
  correctChars: number,
  totalChars: number
): number {
  if (totalChars === 0) return 100;
  return Math.round((correctChars / totalChars) * 10000) / 100;
}

export function calculateConsistency(wpmHistory: number[]): number {
  if (wpmHistory.length < 2) return 100;
  const mean = wpmHistory.reduce((a, b) => a + b, 0) / wpmHistory.length;
  const variance =
    wpmHistory.reduce((sum, v) => sum + Math.pow(v - mean, 2), 0) /
    wpmHistory.length;
  const stdDev = Math.sqrt(variance);
  const cv = mean > 0 ? (stdDev / mean) * 100 : 0;
  return Math.round(Math.max(0, 100 - cv) * 100) / 100;
}
