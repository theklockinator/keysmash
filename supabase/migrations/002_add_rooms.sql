-- Rooms table for multiplayer
create table public.rooms (
  id uuid default gen_random_uuid() primary key,
  code text not null unique,
  name text not null,
  owner_id uuid references public.profiles(id) on delete cascade not null,
  max_players integer default 4 not null check (max_players between 2 and 8),
  is_ranked boolean default false not null,
  time_control integer default 30 not null check (time_control in (15, 30, 60, 90)),
  password text,
  status text default 'lobby' not null check (status in ('lobby', 'racing', 'finished')),
  created_at timestamptz default now() not null,
  updated_at timestamptz default now() not null
);

-- Indexes
create index idx_rooms_code on public.rooms(code);
create index idx_rooms_owner_id on public.rooms(owner_id);
create index idx_rooms_status on public.rooms(status);
create index idx_rooms_name_search on public.rooms using gin (to_tsvector('english', name));

-- RLS
alter table public.rooms enable row level security;

create policy "Rooms are viewable by everyone" on public.rooms
  for select using (true);

create policy "Users can create rooms" on public.rooms
  for insert with check (auth.uid() = owner_id);

create policy "Owners can update rooms" on public.rooms
  for update using (auth.uid() = owner_id);

create policy "Owners can delete rooms" on public.rooms
  for delete using (auth.uid() = owner_id);

-- Auto-update updated_at
create or replace function public.handle_room_update()
returns trigger as $$
begin
  new.updated_at = now();
  return new;
end;
$$ language plpgsql;

create trigger on_room_updated
  before update on public.rooms
  for each row execute procedure public.handle_room_update();

-- Password verification RPC (avoids exposing passwords in select)
create or replace function public.verify_room_password(room_code text, attempt text)
returns boolean as $$
declare
  stored_password text;
begin
  select password into stored_password from public.rooms where code = room_code;
  if stored_password is null then
    return true;
  end if;
  return stored_password = attempt;
end;
$$ language plpgsql security definer;
