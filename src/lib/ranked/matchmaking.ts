import { generateWords } from "@/lib/typing/engine";
import { getWordList } from "@/lib/typing/wordlists";
import type { MatchState, QueueEntry } from "./realtime";

const ELO_RANGE_INITIAL = 150;
const ELO_RANGE_EXPAND_PER_SEC = 10;
const WORDS_PER_MINUTE_ESTIMATE = 60;

export function canMatch(a: QueueEntry, b: QueueEntry): boolean {
  if (a.duration !== b.duration) return false;
  const waitTimeA = (Date.now() - a.joinedAt) / 1000;
  const waitTimeB = (Date.now() - b.joinedAt) / 1000;
  const maxWait = Math.max(waitTimeA, waitTimeB);
  const range = ELO_RANGE_INITIAL + maxWait * ELO_RANGE_EXPAND_PER_SEC;
  return Math.abs(a.elo - b.elo) <= range;
}

export function createMatch(playerA: QueueEntry, playerB: QueueEntry): MatchState {
  const duration = playerA.duration;
  const wordCount = Math.ceil((duration / 60) * WORDS_PER_MINUTE_ESTIMATE * 2.5);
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
