-- ============================================================
--  Realtime Tic-Tac-Toe — Supabase schema
--  Run this in your Supabase project: SQL Editor > New query > paste > Run
-- ============================================================

-- 1) The games table -----------------------------------------
create table if not exists public.games (
  id            uuid primary key default gen_random_uuid(),
  player_x      uuid not null references auth.users (id) on delete cascade,
  player_o      uuid references auth.users (id) on delete set null,
  board         jsonb not null default '[null,null,null,null,null,null,null,null,null]'::jsonb,
  current_turn  text  not null default 'X' check (current_turn in ('X','O')),
  status        text  not null default 'waiting' check (status in ('waiting','active','finished')),
  winner        text  check (winner in ('X','O','draw')),
  created_at    timestamptz not null default now()
);

-- 2) Enable Row Level Security -------------------------------
alter table public.games enable row level security;

-- 3) Policies ------------------------------------------------
-- Any logged-in user can read games (needed for the lobby + spectating).
create policy "Authenticated can read games"
  on public.games for select
  to authenticated
  using (true);

-- A logged-in user can create a game, but only as player_x = themselves.
create policy "Users can create their own games"
  on public.games for insert
  to authenticated
  with check (auth.uid() = player_x);

-- Players in a game (or someone joining an open seat) can update it.
create policy "Players can update their game"
  on public.games for update
  to authenticated
  using (
    auth.uid() = player_x
    or auth.uid() = player_o
    or player_o is null   -- allows a second player to claim the open seat
  )
  with check (
    auth.uid() = player_x
    or auth.uid() = player_o
  );

-- 4) Enable Realtime on the table ----------------------------
-- This lets clients subscribe to INSERT/UPDATE changes.
alter publication supabase_realtime add table public.games;
