import { getWordList } from "./wordlists";

// --- Seeded PRNG (mulberry32) ---

function mulberry32(seed: number): () => number {
  return function () {
    seed |= 0;
    seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function hashString(str: string): number {
  let hash = 0;
  for (let i = 0; i < str.length; i++) {
    hash = ((hash << 5) - hash + str.charCodeAt(i)) | 0;
  }
  return hash;
}

// --- Gimmick Definitions ---

export interface DailyGimmick {
  id: string;
  name: string;
  description: string;
  transform: (words: string[], rng: () => number) => string;
  displayEffect?: "hidden";
}

const GIMMICKS: DailyGimmick[] = [
  {
    id: "reversed",
    name: "reversed",
    description: "every word is spelled backwards",
    transform: (words) =>
      words.map((w) => w.split("").reverse().join("")).join(" "),
  },
  {
    id: "uppercase",
    name: "UPPERCASE",
    description: "EVERYTHING IS IN CAPS",
    transform: (words) => words.map((w) => w.toUpperCase()).join(" "),
  },
  {
    id: "numbers",
    name: "numbers",
    description: "random numbers mixed in with words",
    transform: (words, rng) => {
      const result: string[] = [];
      for (let i = 0; i < words.length; i++) {
        result.push(words[i]);
        if ((i + 1) % 3 === 0 && i < words.length - 1) {
          result.push(String(Math.floor(rng() * 900) + 100));
        }
      }
      return result.join(" ");
    },
  },
  {
    id: "punctuation",
    name: "punctuation!",
    description: "heavy punctuation after every word",
    transform: (words, rng) => {
      const puncs = [".", ",", "!", "?", ";", ":"];
      return words
        .map((w) => w + puncs[Math.floor(rng() * puncs.length)])
        .join(" ");
    },
  },
  {
    id: "snake_case",
    name: "snake_case",
    description: "words_connected_by_underscores",
    transform: (words, rng) => {
      const result: string[] = [];
      let i = 0;
      while (i < words.length) {
        const groupSize = Math.min(
          2 + Math.floor(rng() * 2),
          words.length - i
        );
        result.push(words.slice(i, i + groupSize).join("_"));
        i += groupSize;
      }
      return result.join(" ");
    },
  },
  {
    id: "alternating",
    name: "aLtErNaTiNg",
    description: "alternating case on every character",
    transform: (words) => {
      let idx = 0;
      return words
        .map((w) => {
          const t = w
            .split("")
            .map((c) => {
              const r = idx % 2 === 0 ? c.toLowerCase() : c.toUpperCase();
              idx++;
              return r;
            })
            .join("");
          idx++;
          return t;
        })
        .join(" ");
    },
  },
  {
    id: "marathon",
    name: "marathon",
    description: "only long and difficult words",
    transform: (words) => words.join(" "),
  },
  {
    id: "double",
    name: "double trouble",
    description: "every word appears twice in a row",
    transform: (words) => words.flatMap((w) => [w, w]).join(" "),
  },
  {
    id: "hidden",
    name: "hidden",
    description: "text is hidden until you get close",
    transform: (words) => words.join(" "),
    displayEffect: "hidden",
  },
  {
    id: "brackets",
    name: "[brackets]",
    description: "words wrapped in various brackets",
    transform: (words, rng) => {
      const pairs: [string, string][] = [
        ["[", "]"],
        ["{", "}"],
        ["(", ")"],
        ["<", ">"],
      ];
      return words
        .map((w) => {
          const p = pairs[Math.floor(rng() * pairs.length)];
          return p[0] + w + p[1];
        })
        .join(" ");
    },
  },
  {
    id: "suffix",
    name: "suffixed",
    description: "random suffixes glued onto every word",
    transform: (words, rng) => {
      const suffixes = [
        "ing",
        "ed",
        "ly",
        "tion",
        "ness",
        "ment",
        "able",
        "ful",
      ];
      return words
        .map((w) => w + suffixes[Math.floor(rng() * suffixes.length)])
        .join(" ");
    },
  },
  {
    id: "camelCase",
    name: "camelCase",
    description: "words joined together in camelCase",
    transform: (words, rng) => {
      const result: string[] = [];
      let i = 0;
      while (i < words.length) {
        const groupSize = Math.min(
          2 + Math.floor(rng() * 2),
          words.length - i
        );
        const group = words.slice(i, i + groupSize);
        const camel =
          group[0] +
          group
            .slice(1)
            .map((w) => w.charAt(0).toUpperCase() + w.slice(1))
            .join("");
        result.push(camel);
        i += groupSize;
      }
      return result.join(" ");
    },
  },
];

// --- Daily Challenge Generator ---

export function getGMTDateString(date?: Date): string {
  const d = date ?? new Date();
  return d.toISOString().split("T")[0];
}

export interface DailyChallenge {
  text: string;
  gimmick: DailyGimmick;
  dateString: string;
}

export function getDailyChallenge(dateString?: string): DailyChallenge {
  const ds = dateString ?? getGMTDateString();
  const seed = hashString("keysmash-daily-" + ds);
  const rng = mulberry32(seed);

  const gimmickIndex = Math.floor(rng() * GIMMICKS.length);
  const gimmick = GIMMICKS[gimmickIndex];

  const isMarathon = gimmick.id === "marathon";
  const baseList = getWordList("english1k");
  const wordList = isMarathon ? baseList.filter((w) => w.length >= 6) : baseList;

  const wordCount = gimmick.id === "double" ? 80 : 150;

  const words: string[] = [];
  for (let i = 0; i < wordCount; i++) {
    words.push(wordList[Math.floor(rng() * wordList.length)]);
  }

  const text = gimmick.transform(words, rng);

  return { text, gimmick, dateString: ds };
}

export function getAllGimmicks(): DailyGimmick[] {
  return [...GIMMICKS];
}
