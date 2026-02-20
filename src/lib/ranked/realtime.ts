import { createClient } from "@/lib/supabase/client";
import { canMatch, createMatch } from "./matchmaking";
import type { RealtimeChannel } from "@supabase/supabase-js";

export interface QueueEntry {
  userId: string;
  username: string;
  elo: number;
  joinedAt: number;
  duration: number;
}

export interface MatchState {
  matchId: string;
  text: string;
  duration: number;
  players: {
    id: string;
    username: string;
    elo: number;
    progress: number;
    wpm: number;
    finished: boolean;
    finishTime?: number;
  }[];
  status: "countdown" | "racing" | "finished";
  startTime: number;
  countdownEnd: number;
}

function parsePresenceToQueue(
  presenceState: Record<string, unknown[]>
): QueueEntry[] {
  return Object.values(presenceState)
    .flat()
    .map((p) => {
      const entry = p as Record<string, unknown>;
      return {
        userId: entry.userId as string,
        username: entry.username as string,
        elo: entry.elo as number,
        joinedAt: entry.joinedAt as number,
        duration: entry.duration as number,
      };
    });
}

export function joinMatchmakingQueue(
  entry: QueueEntry,
  onMatched: (match: MatchState) => void,
  onQueueUpdate: (count: number) => void
): { channel: RealtimeChannel; leave: () => void } {
  const supabase = createClient();
  const channelName = `matchmaking:${entry.duration}`;
  const channel = supabase.channel(channelName, {
    config: { presence: { key: entry.userId } },
  });

  let matched = false;

  channel
    .on("presence", { event: "sync" }, () => {
      if (matched) return;

      const state = channel.presenceState();
      const queue = parsePresenceToQueue(state);
      onQueueUpdate(queue.length);

      if (queue.length < 2) return;

      const sorted = [...queue].sort((a, b) => a.joinedAt - b.joinedAt);
      const isCoordinator = sorted[0].userId === entry.userId;
      if (!isCoordinator) return;

      for (let i = 0; i < sorted.length - 1; i++) {
        for (let j = i + 1; j < sorted.length; j++) {
          if (canMatch(sorted[i], sorted[j])) {
            matched = true;
            const match = createMatch(sorted[i], sorted[j]);

            channel.send({
              type: "broadcast",
              event: "match_found",
              payload: match,
            });

            if (match.players.some((p) => p.id === entry.userId)) {
              onMatched(match);
            }
            return;
          }
        }
      }
    })
    .on("broadcast", { event: "match_found" }, ({ payload }) => {
      const match = payload as MatchState;
      if (match.players.some((p) => p.id === entry.userId)) {
        matched = true;
        onMatched(match);
      }
    })
    .subscribe(async (status) => {
      if (status === "SUBSCRIBED") {
        await channel.track({
          userId: entry.userId,
          username: entry.username,
          elo: entry.elo,
          joinedAt: Date.now(),
          duration: entry.duration,
        });
      }
    });

  return {
    channel,
    leave: () => {
      channel.untrack();
      supabase.removeChannel(channel);
    },
  };
}

export interface PlayerProgress {
  userId: string;
  progress: number;
  wpm: number;
  finished: boolean;
}

export function joinMatchChannel(
  matchId: string,
  userId: string,
  onStateUpdate: (state: MatchState) => void,
  onPlayerProgress: (progress: PlayerProgress) => void
): { channel: RealtimeChannel; sendProgress: (progress: number, wpm: number, finished: boolean) => void; leave: () => void } {
  const supabase = createClient();
  const channel = supabase.channel(`match:${matchId}`);

  channel
    .on("broadcast", { event: "state_update" }, ({ payload }) => {
      onStateUpdate(payload as MatchState);
    })
    .on("broadcast", { event: "player_progress" }, ({ payload }) => {
      onPlayerProgress(payload as PlayerProgress);
    })
    .subscribe();

  const sendProgress = (progress: number, wpm: number, finished: boolean) => {
    channel.send({
      type: "broadcast",
      event: "player_progress",
      payload: { userId, progress, wpm, finished },
    });
  };

  return {
    channel,
    sendProgress,
    leave: () => supabase.removeChannel(channel),
  };
}
