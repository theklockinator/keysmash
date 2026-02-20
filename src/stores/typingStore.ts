import { create } from "zustand";
import {
  TestConfig,
  TestStatus,
  TestResult,
  WordState,
  Keystroke,
  generateWords,
  initWordStates,
  calculateWpm,
  calculateRawWpm,
  calculateAccuracy,
  calculateConsistency,
} from "@/lib/typing/engine";
import { getWordList, WordListId } from "@/lib/typing/wordlists";

interface TypingState {
  config: TestConfig;
  status: TestStatus;
  words: WordState[];
  rawText: string[];
  currentWordIndex: number;
  currentCharIndex: number;
  keystrokes: Keystroke[];
  correctChars: number;
  incorrectChars: number;
  extraChars: number;
  totalTyped: number;
  startTime: number | null;
  elapsed: number;
  timeLeft: number;
  wpmHistory: number[];
  result: TestResult | null;
  wordListId: WordListId;

  setConfig: (config: Partial<TestConfig>) => void;
  setWordList: (id: WordListId) => void;
  reset: () => void;
  startTest: () => void;
  handleKeyPress: (key: string) => void;
  tick: () => void;
  finishTest: () => void;
}

const DEFAULT_CONFIG: TestConfig = {
  mode: "time",
  duration: 30,
  wordCount: 0,
};

function genWords(config: TestConfig, wordListId: WordListId) {
  const list = getWordList(wordListId);
  const count = config.mode === "words" ? config.wordCount : 200;
  return generateWords(list, count);
}

export const useTypingStore = create<TypingState>()((set, get) => ({
  config: DEFAULT_CONFIG,
  status: "idle",
  words: [],
  rawText: [],
  currentWordIndex: 0,
  currentCharIndex: 0,
  keystrokes: [],
  correctChars: 0,
  incorrectChars: 0,
  extraChars: 0,
  totalTyped: 0,
  startTime: null,
  elapsed: 0,
  timeLeft: DEFAULT_CONFIG.duration,
  wpmHistory: [],
  result: null,
  wordListId: "english200",

  setConfig: (partial) => {
    const config = { ...get().config, ...partial };
    set({ config });
    get().reset();
  },

  setWordList: (id) => {
    set({ wordListId: id });
    get().reset();
  },

  reset: () => {
    const { config, wordListId } = get();
    const raw = genWords(config, wordListId);
    set({
      status: "idle",
      words: initWordStates(raw),
      rawText: raw,
      currentWordIndex: 0,
      currentCharIndex: 0,
      keystrokes: [],
      correctChars: 0,
      incorrectChars: 0,
      extraChars: 0,
      totalTyped: 0,
      startTime: null,
      elapsed: 0,
      timeLeft: config.mode === "time" ? config.duration : 0,
      wpmHistory: [],
      result: null,
    });
  },

  startTest: () => {
    set({ status: "running", startTime: performance.now() });
  },

  handleKeyPress: (key: string) => {
    const state = get();
    if (state.status === "finished") return;

    if (state.status === "idle") {
      state.startTest();
    }

    const { words, currentWordIndex, currentCharIndex, keystrokes } = get();
    const now = performance.now();
    const word = words[currentWordIndex];
    if (!word) return;

    if (key === "Backspace") {
      if (currentCharIndex > 0) {
        const newWords = [...words];
        const newWord = { ...newWords[currentWordIndex], chars: [...word.chars] };

        if (currentCharIndex > newWord.chars.length) {
          // impossible given our logic but safe guard
          return;
        }

        if (currentCharIndex <= get().rawText[currentWordIndex].length) {
          newWord.chars[currentCharIndex - 1] = {
            ...newWord.chars[currentCharIndex - 1],
            status: "pending",
          };
        } else {
          newWord.chars = newWord.chars.slice(0, -1);
        }

        newWords[currentWordIndex] = newWord;

        const wasCorrect = word.chars[currentCharIndex - 1]?.status === "correct";
        set({
          words: newWords,
          currentCharIndex: currentCharIndex - 1,
          correctChars: wasCorrect ? get().correctChars - 1 : get().correctChars,
          incorrectChars: !wasCorrect ? Math.max(0, get().incorrectChars - 1) : get().incorrectChars,
          keystrokes: [
            ...keystrokes,
            { key, timestamp: now, correct: true, index: currentCharIndex - 1 },
          ],
        });
      }
      return;
    }

    if (key === " " || key === "Space") {
      if (currentCharIndex === 0) return;

      const newWords = [...words];
      const newWord = { ...newWords[currentWordIndex] };
      const targetLen = get().rawText[currentWordIndex].length;
      const missed = Math.max(0, targetLen - currentCharIndex);

      newWord.completed = true;
      newWord.hasError =
        newWord.chars.some((c) => c.status === "incorrect" || c.status === "extra") ||
        missed > 0;
      newWords[currentWordIndex] = newWord;

      const spaceCorrect = !newWord.hasError;
      const nextIndex = currentWordIndex + 1;
      if (get().config.mode === "words" && nextIndex >= words.length) {
        set({
          words: newWords,
          correctChars: spaceCorrect ? get().correctChars + 1 : get().correctChars,
          totalTyped: get().totalTyped + 1,
        });
        get().finishTest();
        return;
      }

      set({
        words: newWords,
        currentWordIndex: nextIndex,
        currentCharIndex: 0,
        correctChars: spaceCorrect ? get().correctChars + 1 : get().correctChars,
        totalTyped: get().totalTyped + 1,
        keystrokes: [
          ...keystrokes,
          { key: " ", timestamp: now, correct: spaceCorrect, index: currentCharIndex },
        ],
      });
      return;
    }

    if (key.length !== 1) return;

    const newWords = [...words];
    const newWord = { ...newWords[currentWordIndex], chars: [...word.chars] };
    const targetChar = get().rawText[currentWordIndex][currentCharIndex];

    if (currentCharIndex < get().rawText[currentWordIndex].length) {
      const isCorrect = key === targetChar;
      newWord.chars[currentCharIndex] = {
        char: targetChar,
        status: isCorrect ? "correct" : "incorrect",
      };
      if (!isCorrect) newWord.hasError = true;
      newWords[currentWordIndex] = newWord;

      set({
        words: newWords,
        currentCharIndex: currentCharIndex + 1,
        correctChars: isCorrect ? get().correctChars + 1 : get().correctChars,
        incorrectChars: !isCorrect ? get().incorrectChars + 1 : get().incorrectChars,
        totalTyped: get().totalTyped + 1,
        keystrokes: [
          ...keystrokes,
          { key, timestamp: now, correct: isCorrect, index: currentCharIndex },
        ],
      });
    } else {
      newWord.chars.push({ char: key, status: "extra" });
      newWord.hasError = true;
      newWords[currentWordIndex] = newWord;

      set({
        words: newWords,
        currentCharIndex: currentCharIndex + 1,
        extraChars: get().extraChars + 1,
        totalTyped: get().totalTyped + 1,
        keystrokes: [
          ...keystrokes,
          { key, timestamp: now, correct: false, index: currentCharIndex },
        ],
      });
    }
  },

  tick: () => {
    const state = get();
    if (state.status !== "running" || !state.startTime) return;

    const elapsed = (performance.now() - state.startTime) / 1000;
    const currentWpm = calculateWpm(state.correctChars, elapsed);

    const wpmHistory = [...state.wpmHistory];
    if (Math.floor(elapsed) > wpmHistory.length) {
      wpmHistory.push(currentWpm);
    }

    if (state.config.mode === "time") {
      const timeLeft = Math.max(0, state.config.duration - elapsed);
      set({ elapsed, timeLeft, wpmHistory });
      if (timeLeft <= 0) {
        state.finishTest();
      }
    } else {
      set({ elapsed, wpmHistory });
    }
  },

  finishTest: () => {
    const state = get();
    const elapsed = state.startTime
      ? (performance.now() - state.startTime) / 1000
      : state.elapsed;

    const result: TestResult = {
      wpm: calculateWpm(state.correctChars, elapsed),
      rawWpm: calculateRawWpm(state.totalTyped, elapsed),
      accuracy: calculateAccuracy(state.correctChars, state.totalTyped),
      consistency: calculateConsistency(state.wpmHistory),
      correctChars: state.correctChars,
      incorrectChars: state.incorrectChars,
      extraChars: state.extraChars,
      missedChars: 0,
      totalChars: state.totalTyped,
      duration: elapsed,
      mode: state.config.mode,
      config: state.config,
      keystrokes: state.keystrokes,
      wpmHistory: state.wpmHistory,
    };

    set({ status: "finished", result, elapsed });
  },
}));
