-- Profiles table (extends Supabase auth.users)
create table public.profiles (
  id uuid references auth.users on delete cascade primary key,
  username text unique not null,
  display_name text,
  avatar_url text,
  elo_rating integer default 1000 not null,
  rank_tier text default 'unranked' not null,
  games_played integer default 0 not null,
  games_won integer default 0 not null,
  created_at timestamptz default now() not null,
  updated_at timestamptz default now() not null
);

-- Test results
create table public.test_results (
  id uuid default gen_random_uuid() primary key,
  user_id uuid references public.profiles(id) on delete cascade not null,
  mode text not null check (mode in ('time', 'words', 'ranked')),
  duration real not null,
  wpm integer not null,
  raw_wpm integer not null,
  accuracy real not null,
  consistency real not null,
  correct_chars integer not null,
  incorrect_chars integer not null,
  extra_chars integer not null,
  missed_chars integer default 0 not null,
  total_chars integer not null,
  char_stats jsonb default '{}' not null,
  replay_data jsonb default '{}' not null,
  config jsonb default '{}' not null,
  wpm_history jsonb default '[]' not null,
  created_at timestamptz default now() not null
);

-- Seasons
create table public.seasons (
  id uuid default gen_random_uuid() primary key,
  name text not null,
  start_date timestamptz not null,
  end_date timestamptz,
  is_active boolean default false not null
);

-- Ranked matches
create table public.ranked_matches (
  id uuid default gen_random_uuid() primary key,
  player1_id uuid references public.profiles(id) on delete set null,
  player2_id uuid references public.profiles(id) on delete set null,
  winner_id uuid references public.profiles(id) on delete set null,
  text_content text not null,
  player1_wpm integer not null,
  player2_wpm integer not null,
  player1_accuracy real,
  player2_accuracy real,
  elo_change integer not null,
  season_id uuid references public.seasons(id) on delete set null,
  created_at timestamptz default now() not null
);

-- Friendships
create table public.friendships (
  id uuid default gen_random_uuid() primary key,
  user_id uuid references public.profiles(id) on delete cascade not null,
  friend_id uuid references public.profiles(id) on delete cascade not null,
  status text default 'pending' not null check (status in ('pending', 'accepted', 'blocked')),
  created_at timestamptz default now() not null,
  unique(user_id, friend_id)
);

-- Achievements
create table public.achievements (
  id uuid default gen_random_uuid() primary key,
  user_id uuid references public.profiles(id) on delete cascade not null,
  achievement_type text not null,
  unlocked_at timestamptz default now() not null,
  unique(user_id, achievement_type)
);

-- Daily challenges
create table public.daily_challenges (
  id uuid default gen_random_uuid() primary key,
  challenge_date date unique not null,
  text_content text not null,
  mode_config jsonb default '{}' not null,
  created_at timestamptz default now() not null
);

-- Daily challenge results
create table public.daily_challenge_results (
  id uuid default gen_random_uuid() primary key,
  challenge_date date not null,
  user_id uuid references public.profiles(id) on delete cascade not null,
  wpm integer not null,
  accuracy real not null,
  gimmick text not null default '',
  created_at timestamptz default now() not null,
  unique(challenge_date, user_id)
);

-- User settings
create table public.user_settings (
  id uuid default gen_random_uuid() primary key,
  user_id uuid references public.profiles(id) on delete cascade unique not null,
  theme jsonb default '{}' not null,
  font_family text default '''Geist Mono'', monospace' not null,
  font_size integer default 24 not null,
  cursor_style text default 'line' not null,
  smooth_caret boolean default true not null,
  sound_pack text default 'none' not null,
  show_live_wpm boolean default true not null,
  show_timer boolean default true not null,
  show_progress_bar boolean default true not null,
  focus_mode boolean default false not null,
  updated_at timestamptz default now() not null
);

-- Indexes
create index idx_test_results_user_id on public.test_results(user_id);
create index idx_test_results_created_at on public.test_results(created_at desc);
create index idx_test_results_mode on public.test_results(mode);
create index idx_test_results_wpm on public.test_results(wpm desc);
create index idx_ranked_matches_players on public.ranked_matches(player1_id, player2_id);
create index idx_ranked_matches_season on public.ranked_matches(season_id);
create index idx_profiles_elo on public.profiles(elo_rating desc);
create index idx_profiles_username on public.profiles(username);
create index idx_friendships_user on public.friendships(user_id);
create index idx_daily_challenges_date on public.daily_challenges(challenge_date);
create index idx_daily_results_date on public.daily_challenge_results(challenge_date);
create index idx_daily_results_wpm on public.daily_challenge_results(wpm desc);

-- RLS policies
alter table public.profiles enable row level security;
alter table public.test_results enable row level security;
alter table public.ranked_matches enable row level security;
alter table public.friendships enable row level security;
alter table public.achievements enable row level security;
alter table public.user_settings enable row level security;
alter table public.daily_challenges enable row level security;
alter table public.daily_challenge_results enable row level security;
alter table public.seasons enable row level security;

-- Profiles: anyone can read, owners can update
create policy "Profiles are viewable by everyone" on public.profiles
  for select using (true);

create policy "Users can update own profile" on public.profiles
  for update using (auth.uid() = id);

create policy "Users can insert own profile" on public.profiles
  for insert with check (auth.uid() = id);

-- Test results: owners can CRUD, others can read
create policy "Test results are viewable by everyone" on public.test_results
  for select using (true);

create policy "Users can insert own test results" on public.test_results
  for insert with check (auth.uid() = user_id);

create policy "Users can delete own test results" on public.test_results
  for delete using (auth.uid() = user_id);

-- Ranked matches: readable by all
create policy "Ranked matches are viewable by everyone" on public.ranked_matches
  for select using (true);

create policy "Ranked matches can be inserted by auth users" on public.ranked_matches
  for insert with check (auth.uid() in (player1_id, player2_id));

-- Friendships
create policy "Users can view own friendships" on public.friendships
  for select using (auth.uid() in (user_id, friend_id));

create policy "Users can create friendships" on public.friendships
  for insert with check (auth.uid() = user_id);

create policy "Users can update own friendships" on public.friendships
  for update using (auth.uid() in (user_id, friend_id));

create policy "Users can delete own friendships" on public.friendships
  for delete using (auth.uid() in (user_id, friend_id));

-- Achievements
create policy "Achievements are viewable by everyone" on public.achievements
  for select using (true);

create policy "Users can insert own achievements" on public.achievements
  for insert with check (auth.uid() = user_id);

-- User settings
create policy "Users can view own settings" on public.user_settings
  for select using (auth.uid() = user_id);

create policy "Users can insert own settings" on public.user_settings
  for insert with check (auth.uid() = user_id);

create policy "Users can update own settings" on public.user_settings
  for update using (auth.uid() = user_id);

-- Daily challenges: readable by all
create policy "Daily challenges are viewable by everyone" on public.daily_challenges
  for select using (true);

-- Daily challenge results
create policy "Daily challenge results are viewable by everyone" on public.daily_challenge_results
  for select using (true);

create policy "Users can insert own daily challenge results" on public.daily_challenge_results
  for insert with check (auth.uid() = user_id);

-- Seasons: readable by all
create policy "Seasons are viewable by everyone" on public.seasons
  for select using (true);

-- Function to create profile on signup
create or replace function public.handle_new_user()
returns trigger as $$
begin
  insert into public.profiles (id, username, display_name, avatar_url)
  values (
    new.id,
    coalesce(new.raw_user_meta_data->>'username', 'user_' || left(new.id::text, 8)),
    coalesce(new.raw_user_meta_data->>'display_name', new.raw_user_meta_data->>'full_name', ''),
    coalesce(new.raw_user_meta_data->>'avatar_url', '')
  );
  insert into public.user_settings (user_id) values (new.id);
  return new;
end;
$$ language plpgsql security definer;

create trigger on_auth_user_created
  after insert on auth.users
  for each row execute procedure public.handle_new_user();
