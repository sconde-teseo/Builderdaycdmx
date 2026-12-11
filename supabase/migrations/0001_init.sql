-- FinArcade: marcador compartido (global y por sala de amigos)
create table if not exists public.scores (
  id bigint generated always as identity primary key,
  room_code text,
  player text not null check (char_length(player) between 1 and 24),
  game text not null check (game in ('slice','hurry','supermarket')),
  score integer not null check (score between 0 and 1000000),
  final_capital numeric,
  created_at timestamptz not null default now()
);

create index if not exists scores_room_idx on public.scores (room_code, created_at desc);
create index if not exists scores_game_idx on public.scores (game, score desc);

alter table public.scores enable row level security;

-- Juego público y sin login: cualquiera lee e inserta, nadie edita ni borra.
create policy "scores_read" on public.scores for select to anon, authenticated using (true);
create policy "scores_insert" on public.scores for insert to anon, authenticated
  with check (room_code is null or char_length(room_code) between 3 and 8);

-- Ranking en vivo para la sala de amigos
alter publication supabase_realtime add table public.scores;
