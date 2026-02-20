import { createClient } from "@/lib/supabase/client";
import { TestResult } from "./engine";

export async function saveTestResult(result: TestResult): Promise<boolean> {
  const supabase = createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) return false;

  const { error } = await supabase.from("test_results").insert({
    user_id: user.id,
    mode: result.mode,
    duration: result.duration,
    wpm: result.wpm,
    raw_wpm: result.rawWpm,
    accuracy: result.accuracy,
    consistency: result.consistency,
    correct_chars: result.correctChars,
    incorrect_chars: result.incorrectChars,
    extra_chars: result.extraChars,
    missed_chars: result.missedChars,
    total_chars: result.totalChars,
    config: result.config,
    wpm_history: result.wpmHistory,
    replay_data: { keystrokes: result.keystrokes },
    char_stats: {},
  });

  return !error;
}
