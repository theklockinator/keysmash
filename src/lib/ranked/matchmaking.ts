import { generateWords } from "@/lib/typing/engine";
import { getWordList } from "@/lib/typing/wordlists";
import type { MatchState, QueueEntry } from "./realtime";

const ELO_RANGE_INITIAL = 50;
const ELO_RANGE_EXPAND_PER_SEC = 15;
const WORDS_PER_MINUTE_ESTIMATE = 60;

export function getEloRange(waitTimeSeconds: number): number {
  return ELO_RANGE_INITIAL + waitTimeSeconds * ELO_RANGE_EXPAND_PER_SEC;
}

export function eloDistance(a: QueueEntry, b: QueueEntry): number {
  return Math.abs(a.elo - b.elo);
}

export function canMatch(a: QueueEntry, b: QueueEntry): boolean {
  if (a.duration !== b.duration) return false;
  const waitTimeA = (Date.now() - a.joinedAt) / 1000;
  const waitTimeB = (Date.now() - b.joinedAt) / 1000;
  const maxWait = Math.max(waitTimeA, waitTimeB);
  const range = getEloRange(maxWait);
  return eloDistance(a, b) <= range;
}

export function findBestMatch(
  queue: QueueEntry[]
): [QueueEntry, QueueEntry] | null {
  let bestPair: [QueueEntry, QueueEntry] | null = null;
  let bestDiff = Infinity;

  for (let i = 0; i < queue.length - 1; i++) {
    for (let j = i + 1; j < queue.length; j++) {
      if (canMatch(queue[i], queue[j])) {
        const diff = eloDistance(queue[i], queue[j]);
        if (diff < bestDiff) {
          bestDiff = diff;
          bestPair = [queue[i], queue[j]];
        }
      }
    }
  }

  return bestPair;
}

export function createMatch(
  playerA: QueueEntry,
  playerB: QueueEntry
): MatchState {
  const duration = playerA.duration;
  const wordCount = Math.ceil(
    (duration / 60) * WORDS_PER_MINUTE_ESTIMATE * 2.5
  );
  const words = generateWords(getWordList("english200"), wordCount);
  const text = words.join(" ");
  const now = Date.now();

  return {
    matchId: `match_${now}_${Math.random().toString(36).slice(2, 8)}`,
    text,
    duration,
    players: [
      {
        id: playerA.userId,
        username: playerA.username,
        elo: playerA.elo,
        progress: 0,
        wpm: 0,
        finished: false,
      },
      {
        id: playerB.userId,
        username: playerB.username,
        elo: playerB.elo,
        progress: 0,
        wpm: 0,
        finished: false,
      },
    ],
    status: "countdown",
    startTime: now + 4000,
    countdownEnd: now + 4000,
  };
}
