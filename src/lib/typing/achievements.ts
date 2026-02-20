import { TestResult } from "./engine";

export interface AchievementDef {
  type: string;
  name: string;
  description: string;
  icon: string;
}

export const achievementDefs: AchievementDef[] = [
  { type: "first_test", name: "First Steps", description: "Complete your first typing test", icon: "🎯" },
  { type: "wpm_50", name: "Getting Warmed Up", description: "Reach 50 WPM", icon: "🔥" },
  { type: "wpm_80", name: "Cruising Speed", description: "Reach 80 WPM", icon: "💨" },
  { type: "wpm_100", name: "Century Club", description: "Reach 100 WPM", icon: "💯" },
  { type: "wpm_120", name: "Lightning Fingers", description: "Reach 120 WPM", icon: "⚡" },
  { type: "wpm_150", name: "Speed Demon", description: "Reach 150 WPM", icon: "👹" },
  { type: "accuracy_100", name: "Perfectionist", description: "Get 100% accuracy on a test", icon: "✨" },
  { type: "accuracy_99", name: "Near Perfect", description: "Get 99%+ accuracy on a test", icon: "🎯" },
  { type: "tests_10", name: "Dedicated", description: "Complete 10 tests", icon: "📝" },
  { type: "tests_50", name: "Regular", description: "Complete 50 tests", icon: "📚" },
  { type: "tests_100", name: "Committed", description: "Complete 100 tests", icon: "🏆" },
  { type: "tests_500", name: "Veteran", description: "Complete 500 tests", icon: "⭐" },
  { type: "tests_1000", name: "Legend", description: "Complete 1000 tests", icon: "👑" },
  { type: "ranked_first_win", name: "First Blood", description: "Win your first ranked match", icon: "⚔️" },
  { type: "ranked_10_wins", name: "Rising Star", description: "Win 10 ranked matches", icon: "🌟" },
  { type: "ranked_streak_5", name: "On Fire", description: "Win 5 ranked matches in a row", icon: "🔥" },
  { type: "ranked_streak_10", name: "Unstoppable", description: "Win 10 ranked matches in a row", icon: "🚀" },
  { type: "ranked_gold", name: "Gold Standard", description: "Reach Gold rank", icon: "🥇" },
  { type: "ranked_diamond", name: "Diamond Hands", description: "Reach Diamond rank", icon: "💎" },
  { type: "ranked_master", name: "Grand Master", description: "Reach Master rank", icon: "🏅" },
  { type: "night_owl", name: "Night Owl", description: "Complete a test after midnight", icon: "🦉" },
  { type: "early_bird", name: "Early Bird", description: "Complete a test before 6 AM", icon: "🐦" },
  { type: "consistency_95", name: "Rock Steady", description: "Get 95%+ consistency score", icon: "🪨" },
  { type: "daily_streak_7", name: "Week Warrior", description: "Complete the daily challenge 7 days in a row", icon: "📅" },
  { type: "daily_streak_30", name: "Monthly Master", description: "Complete the daily challenge 30 days in a row", icon: "📆" },
];

export function checkAchievements(
  result: TestResult,
  totalTests: number,
  existingAchievements: Set<string>
): string[] {
  const newAchievements: string[] = [];

  const check = (type: string, condition: boolean) => {
    if (condition && !existingAchievements.has(type)) {
      newAchievements.push(type);
    }
  };

  check("first_test", totalTests >= 1);
  check("tests_10", totalTests >= 10);
  check("tests_50", totalTests >= 50);
  check("tests_100", totalTests >= 100);
  check("tests_500", totalTests >= 500);
  check("tests_1000", totalTests >= 1000);

  check("wpm_50", result.wpm >= 50);
  check("wpm_80", result.wpm >= 80);
  check("wpm_100", result.wpm >= 100);
  check("wpm_120", result.wpm >= 120);
  check("wpm_150", result.wpm >= 150);

  check("accuracy_100", result.accuracy === 100);
  check("accuracy_99", result.accuracy >= 99);
  check("consistency_95", result.consistency >= 95);

  const hour = new Date().getHours();
  check("night_owl", hour >= 0 && hour < 4);
  check("early_bird", hour >= 4 && hour < 6);

  return newAchievements;
}

export function getAchievementDef(type: string): AchievementDef | undefined {
  return achievementDefs.find((a) => a.type === type);
}
