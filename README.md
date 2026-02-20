# keysmash

A sleek, minimalistic ranked typing web app. Compete in real-time 1v1 matches, climb the ELO leaderboard, and track your improvement with deep statistics.

## Features

- **Typing Engine** — Timed and word-count modes with real-time WPM, accuracy, and consistency tracking
- **Ranked Mode** — ELO-based 1v1 matchmaking with rank tiers (Bronze through Grandmaster)
- **Leaderboard** — Global rankings filtered by time period and mode
- **Statistics** — WPM/accuracy trends, keyboard error heatmap, test history, and head-to-head comparison
- **Daily Challenge** — One shared text per day with a dedicated leaderboard
- **Practice Mode** — Targeted drills based on your weakest characters
- **Multiplayer Rooms** — Private rooms for casual races with friends
- **Customization** — 12+ themes, font selection, cursor styles, sound packs, and UI toggles
- **Achievements** — 25 unlockable achievements for milestones
- **Typing Replays** — Playback with speed control
- **Anti-Cheat** — Server-side replay analysis for suspicious patterns

## Tech Stack

- **Next.js 15** (App Router) + TypeScript
- **Tailwind CSS v4** with CSS variable theming
- **Supabase** (PostgreSQL + Auth + Realtime + Edge Functions)
- **Zustand** for state management
- **Recharts** for data visualization
- **Framer Motion** for animations

## Getting Started

```bash
# Install dependencies
npm install

# Set up environment variables
cp .env.local.example .env.local
# Fill in your Supabase project URL and anon key

# Run the database migration
# (Apply supabase/migrations/001_initial_schema.sql to your Supabase project)

# Start development server
npm run dev
```

Open [http://localhost:3000](http://localhost:3000).

## Environment Variables

| Variable | Description |
|---|---|
| `NEXT_PUBLIC_SUPABASE_URL` | Your Supabase project URL |
| `NEXT_PUBLIC_SUPABASE_ANON_KEY` | Your Supabase anon/public key |

## Project Structure

```
src/
  app/           — Next.js pages (type, ranked, daily, practice, leaderboard, stats, settings, profiles, rooms)
  components/    — React components (typing/, ranked/, stats/, ui/, layout/)
  lib/           — Core logic (typing engine, themes, supabase clients, ranked/elo, achievements, anti-cheat)
  stores/        — Zustand stores (typing, settings, auth)
  hooks/         — Custom hooks (matchmaking, supabase)
supabase/
  migrations/    — SQL schema
  functions/     — Edge Functions (ELO calculation)
```
